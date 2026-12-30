"""Minimal FastAPI backend exposing the WhatsApp Cold Start pipeline."""
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import uuid
import zipfile
from collections import Counter
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.txt_to_jsonl import convert_exports, parse_txt_messages  # noqa: E402

MAX_MESSAGES = int(os.environ.get("MAX_MESSAGES", "5000"))
JOB_TTL_SECONDS = 15 * 60  # 15 minutes
TMP_BASE = Path(tempfile.gettempdir())

raw_origins = os.environ.get("CORS_ORIGINS", "*").strip()
CORS_ORIGINS = [o.strip() for o in raw_origins.split(",") if o.strip()] or ["*"]

app = FastAPI(title="WhatsApp Chat Analyser API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=(CORS_ORIGINS != ["*"]),
    allow_methods=["*"],
    allow_headers=["*"],
)

JOBS: dict[str, dict] = {}
JOBS_LOCK = threading.Lock()


def _cleanup_expired_jobs() -> None:
    """Remove jobs and any leftover temp directories older than JOB_TTL_SECONDS."""
    now = time.time()
    expired_dirs: list[Path] = []
    with JOBS_LOCK:
        expired_ids = [
            jid
            for jid, job in JOBS.items()
            if (job.get("finished_at") or job["created_at"]) + JOB_TTL_SECONDS < now
        ]
        for jid in expired_ids:
            job = JOBS.pop(jid, None)
            if job and job.get("work_dir"):
                expired_dirs.append(job["work_dir"])

    for d in expired_dirs:
        shutil.rmtree(d, ignore_errors=True)


def _extract_txt_contents(filename: str, content_bytes: bytes) -> list[str]:
    """Read .txt content directly or extract all .txt files from a .zip upload."""
    lower = (filename or "").lower()
    if lower.endswith(".zip"):
        texts = []
        try:
            with zipfile.ZipFile(io.BytesIO(content_bytes), "r") as zf:
                for info in zf.infolist():
                    if info.is_dir():
                        continue
                    name = info.filename
                    if name.startswith("__MACOSX/") or Path(name).name.startswith("."):
                        continue
                    if name.lower().endswith(".txt"):
                        texts.append(zf.read(info).decode("utf-8-sig", errors="replace"))
        except zipfile.BadZipFile as exc:
            raise HTTPException(status_code=400, detail=f"Invalid ZIP archive: {exc}") from exc
        return texts
    if lower.endswith(".txt"):
        return [content_bytes.decode("utf-8-sig", errors="replace")]
    raise HTTPException(status_code=400, detail="Unsupported file type. Upload a .txt or .zip file.")


def _build_display_maps(input_dir: Path, result_data: dict) -> dict:
    """Build human-readable name and message-quote maps from input JSONL files."""
    referenced_msgs = set()
    for loop in result_data.get("open_loops", []):
        if loop.get("source_msg"):
            referenced_msgs.add(loop["source_msg"])
        if loop.get("closed_by"):
            referenced_msgs.add(loop["closed_by"])
    for goal in result_data.get("goals", []):
        for mid in goal.get("evidence", []) or []:
            referenced_msgs.add(mid)

    chat_names: dict[str, str] = {}
    chats_file = input_dir / "chats.jsonl"
    if chats_file.exists():
        for line in chats_file.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            c = json.loads(line)
            if c.get("chat_id"):
                chat_names[c["chat_id"]] = c.get("name") or c["chat_id"]

    name_counts: dict[str, Counter] = {}
    message_texts: dict[str, dict] = {}
    msgs_file = input_dir / "messages.jsonl"
    if msgs_file.exists():
        for line in msgs_file.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            m = json.loads(line)
            sid = m.get("sender_id")
            sname = m.get("sender_name")
            if sid and sname:
                name_counts.setdefault(sid, Counter())[sname] += 1
            mid = m.get("id")
            if mid and mid in referenced_msgs:
                message_texts[mid] = {
                    "sender": sname or sid or "",
                    "body": m.get("body") or "",
                    "ts": m.get("ts"),
                }

    person_names = {
        pid: counts.most_common(1)[0][0]
        for pid, counts in name_counts.items()
        if counts
    }

    return {
        "chat_names": chat_names,
        "person_names": person_names,
        "message_texts": message_texts,
    }


def _run_pipeline_job(job_id: str, work_dir: Path) -> None:
    """Execute solution.py in a subprocess and track stage progress from stderr."""
    input_dir = work_dir / "input"
    output_path = work_dir / "output.json"
    stderr_lines: list[str] = []

    try:
        proc = subprocess.Popen(
            [sys.executable, str(ROOT_DIR / "solution.py"), str(input_dir), str(output_path)],
            cwd=str(ROOT_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
        )

        assert proc.stderr is not None
        for raw_line in proc.stderr:
            line = raw_line.strip()
            if line:
                stderr_lines.append(line)
            stage_update = None
            if "Stage 1:" in line:
                stage_update = ("people", 25)
            elif "Stage 2:" in line:
                stage_update = ("orgs", 45)
            elif "Stage 3:" in line:
                stage_update = ("orgs", 55)
            elif "Stage 4:" in line:
                stage_update = ("goals", 68)
            elif "Stage 5:" in line:
                stage_update = ("loops", 82)

            if stage_update:
                with JOBS_LOCK:
                    if job_id in JOBS:
                        JOBS[job_id]["stage"] = stage_update[0]
                        JOBS[job_id]["progress"] = stage_update[1]

        ret_code = proc.wait()
        if ret_code != 0 or not output_path.exists():
            err_msg = "\n".join(stderr_lines[-10:]) or f"Pipeline exited with code {ret_code}"
            with JOBS_LOCK:
                if job_id in JOBS:
                    JOBS[job_id]["stage"] = "error"
                    JOBS[job_id]["error"] = err_msg
                    JOBS[job_id]["finished_at"] = time.time()
            return

        result_data = json.loads(output_path.read_text(encoding="utf-8"))
        result_data["_display"] = _build_display_maps(input_dir, result_data)
        with JOBS_LOCK:
            if job_id in JOBS:
                JOBS[job_id]["stage"] = "done"
                JOBS[job_id]["progress"] = 100
                JOBS[job_id]["result"] = result_data
                JOBS[job_id]["finished_at"] = time.time()

    except Exception as exc:
        with JOBS_LOCK:
            if job_id in JOBS:
                JOBS[job_id]["stage"] = "error"
                JOBS[job_id]["error"] = str(exc)
                JOBS[job_id]["finished_at"] = time.time()
    finally:
        # Auto-delete /tmp/<job_id>/ immediately after completion for privacy
        shutil.rmtree(work_dir, ignore_errors=True)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/preview-senders")
async def preview_senders(file: UploadFile = File(...)):
    content_bytes = await file.read()
    texts = _extract_txt_contents(file.filename or "", content_bytes)
    if not texts:
        raise HTTPException(status_code=400, detail="No .txt chat files found in upload.")

    sender_counts: Counter[str] = Counter()
    total_messages = 0
    for txt in texts:
        msgs = parse_txt_messages(txt)
        total_messages += len(msgs)
        for m in msgs:
            sender_counts[m["sender"]] += 1

    senders = [s for s, _ in sorted(sender_counts.items(), key=lambda x: (-x[1], x[0].lower()))]
    return {
        "senders": senders,
        "total_messages": total_messages,
        "chats_detected": len(texts),
    }


@app.post("/api/analyze")
async def analyze(
    file: UploadFile = File(...),
    user_name: Optional[str] = Form(None),
):
    _cleanup_expired_jobs()

    filename = file.filename or "upload.txt"
    lower = filename.lower()
    if not (lower.endswith(".txt") or lower.endswith(".zip")):
        raise HTTPException(status_code=400, detail="Unsupported file type. Upload a .txt or .zip file.")

    job_id = uuid.uuid4().hex[:12]
    work_dir = TMP_BASE / job_id
    upload_path = work_dir / Path(filename).name
    input_dir = work_dir / "input"
    work_dir.mkdir(parents=True, exist_ok=True)

    try:
        upload_bytes = await file.read()
        upload_path.write_bytes(upload_bytes)
        summary = convert_exports(upload_path, input_dir, user_name=user_name)
    except HTTPException:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise
    except Exception as exc:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail=f"Failed to parse export: {exc}") from exc

    if summary["messages"] == 0:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise HTTPException(status_code=400, detail="No valid WhatsApp messages found in upload.")

    if summary["messages"] > MAX_MESSAGES:
        shutil.rmtree(work_dir, ignore_errors=True)
        raise HTTPException(
            status_code=400,
            detail=f"Export has {summary['messages']} messages, exceeding MAX_MESSAGES={MAX_MESSAGES}.",
        )

    with JOBS_LOCK:
        JOBS[job_id] = {
            "job_id": job_id,
            "stage": "parsing",
            "progress": 10,
            "result": None,
            "error": None,
            "work_dir": work_dir,
            "created_at": time.time(),
            "finished_at": None,
        }

    thread = threading.Thread(target=_run_pipeline_job, args=(job_id, work_dir), daemon=True)
    thread.start()

    return {"job_id": job_id}


@app.get("/api/status/{job_id}")
def get_status(job_id: str):
    _cleanup_expired_jobs()
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found or expired.")
        return {
            "job_id": job["job_id"],
            "stage": job["stage"],
            "progress": job["progress"],
            "result": job["result"],
            "error": job["error"],
        }


@app.get("/api/demo")
def get_demo():
    demo_path = ROOT_DIR / "example" / "answers" / "answers.json"
    if not demo_path.exists():
        raise HTTPException(status_code=404, detail="Demo data not found.")

    raw = json.loads(demo_path.read_text(encoding="utf-8"))
    # Normalize answer-key fields into schema.json output shape
    normalized_loops = []
    for loop in raw.get("open_loops", []):
        source_msgs = loop.get("source_msgs") or []
        closing_msgs = loop.get("closing_msgs") or []
        item = {
            "title": loop["title"],
            "type": loop["type"],
            "owner": loop["owner"],
            "chat_id": loop["chat_id"],
            "source_msg": loop.get("source_msg") or (source_msgs[0] if source_msgs else ""),
            "due": loop.get("due"),
            "status": loop["status"],
            "closed_by": loop.get("closed_by") or (closing_msgs[0] if closing_msgs else None),
        }
        if item["status"] == "open":
            action = loop.get("help")
            why = loop.get("why", "")
            if isinstance(action, dict):
                item["help"] = action
            elif action == "assist":
                item["help"] = {"action": "assist", "next_step": why or "Draft next step", "needs_yes": True}
            elif action == "remind":
                item["help"] = {"action": "remind", "remind_at": "2026-10-25T10:00:00+05:30"}
            else:
                item["help"] = {"action": "leave", "reason": why or "Personal or owned by another person"}
        normalized_loops.append(item)

    demo_payload = {
        "people": raw.get("people", []),
        "organisations": raw.get("organisations", []),
        "chats": raw.get("chats", []),
        "goals": raw.get("goals", []),
        "open_loops": normalized_loops,
    }
    demo_payload["_display"] = _build_display_maps(ROOT_DIR / "example", demo_payload)
    return demo_payload
