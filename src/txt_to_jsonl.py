"""Convert raw WhatsApp .txt exports (or .zip archives of .txt files) into JSONL.

Produces chats.jsonl, messages.jsonl, and seed.json matching the schema expected
by src/data_loader.py, using only the Python standard library.
"""
import argparse
import datetime
import json
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

# Android: 12/05/2026, 9:42 pm - Sender: msg (also supports 24h, seconds, \u202f)
ANDROID_LINE_RE = re.compile(
    r"^[\u200e\ufeff]?(\d{1,2}/\d{1,2}/\d{2,4}),\s+"
    r"(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f]*[apAP][mM])?)\s+-\s+(.*)$"
)

# iOS: [12/05/26, 9:42:10 PM] Sender: msg (also supports 4-digit year, 24h, no seconds)
IOS_LINE_RE = re.compile(
    r"^[\u200e\ufeff]?\[(\d{1,2}/\d{1,2}/\d{2,4}),\s+"
    r"(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f]*[apAP][mM])?)\]\s+(.*)$"
)

# Sender: message separator
SENDER_MSG_RE = re.compile(r"^([^:]+?):\s(.*)$")

# System / omitted media patterns to skip
OMITTED_BODIES = {
    "<media omitted>",
    "image omitted",
    "video omitted",
    "audio omitted",
    "sticker omitted",
    "gif omitted",
    "document omitted",
    "contact card omitted",
    "this message was deleted",
    "you deleted this message",
    "waiting for this message",
    "null",
}

SYSTEM_PHRASES = (
    "messages and calls are end-to-end encrypted",
    "created group",
    "added you",
    "changed the subject",
    "changed this group's icon",
    "changed the group description",
    "joined using this group's invite link",
    "you're now an admin",
    "security code changed",
    "disappearing messages",
)

_DATE_FORMATS_4Y = ("%d/%m/%Y", "%m/%d/%Y")
_DATE_FORMATS_2Y = ("%d/%m/%y", "%m/%d/%y")
_TIME_FORMATS = (
    "%I:%M %p",
    "%I:%M:%S %p",
    "%H:%M",
    "%H:%M:%S",
)


def _parse_timestamp(date_str: str, time_str: str) -> int:
    """Parse WhatsApp date and time strings into a Unix timestamp (seconds)."""
    clean_time = re.sub(r"[\s\u202f]+", " ", time_str.strip()).upper()
    year_part = date_str.split("/")[-1]
    date_formats = _DATE_FORMATS_4Y if len(year_part) == 4 else _DATE_FORMATS_2Y

    for dfmt in date_formats:
        for tfmt in _TIME_FORMATS:
            try:
                dt = datetime.datetime.strptime(f"{date_str} {clean_time}", f"{dfmt} {tfmt}")
                return int(dt.timestamp())
            except ValueError:
                continue

    return 0


def _is_system_or_omitted(body: str) -> bool:
    """Return True if a message body is an omitted-media placeholder or system notice."""
    cleaned = body.strip().strip("\u200e\u200f\ufeff").lower()
    if not cleaned:
        return True
    if cleaned in OMITTED_BODIES:
        return True
    if any(phrase in cleaned for phrase in SYSTEM_PHRASES):
        return True
    return False


def parse_txt_messages(txt_content: str) -> list[dict]:
    """Parse raw WhatsApp .txt export content into a list of message dicts.

    Each returned dict has keys: 'sender', 'ts', 'body'.
    Handles Android and iOS timestamp formats, multi-line messages, and skips
    system lines and media-omitted placeholders.
    """
    parsed = []
    last_was_skipped = False

    for raw_line in txt_content.splitlines():
        line = raw_line.rstrip("\r\n")
        match = ANDROID_LINE_RE.match(line) or IOS_LINE_RE.match(line)

        if match:
            date_str, time_str, payload = match.groups()
            payload = payload.lstrip("\u200e\ufeff")
            sender_match = SENDER_MSG_RE.match(payload)
            if not sender_match:
                # System line without "Sender: body" (e.g. encryption notice, group created)
                last_was_skipped = True
                continue

            sender = sender_match.group(1).strip()
            body = sender_match.group(2)

            if _is_system_or_omitted(body):
                last_was_skipped = True
                continue

            ts = _parse_timestamp(date_str, time_str)
            parsed.append({
                "sender": sender,
                "ts": ts,
                "body": body,
            })
            last_was_skipped = False
        else:
            # Continuation of previous message
            if parsed and not last_was_skipped:
                parsed[-1]["body"] += "\n" + line

    return parsed


def list_senders(txt_content: str) -> list[str]:
    """Return unique sender names found in a WhatsApp .txt export, ordered by frequency."""
    counts = Counter(m["sender"] for m in parse_txt_messages(txt_content))
    return [sender for sender, _ in sorted(counts.items(), key=lambda x: (-x[1], x[0].lower()))]


def _chat_name_from_filename(filename: str) -> str:
    """Derive a clean chat name from a WhatsApp export filename."""
    stem = Path(filename).stem
    for prefix in ("WhatsApp Chat with ", "WhatsApp Chat - ", "WhatsApp Chat "):
        if stem.startswith(prefix):
            stem = stem[len(prefix):]
            break
    return stem.strip() or "WhatsApp Chat"


def _collect_txt_sources(input_paths) -> list[tuple[str, str]]:
    """Load (filename, text_content) pairs from .txt files, directories, or .zip archives."""
    if isinstance(input_paths, (str, Path)):
        paths = [Path(input_paths)]
    else:
        paths = [Path(p) for p in input_paths]

    sources = []
    for p in paths:
        if p.is_dir():
            for child in sorted(p.glob("*.txt")):
                sources.append((child.name, child.read_text(encoding="utf-8-sig", errors="replace")))
        elif p.suffix.lower() == ".zip":
            with zipfile.ZipFile(p, "r") as zf:
                for info in sorted(zf.infolist(), key=lambda i: i.filename):
                    if info.is_dir():
                        continue
                    name = info.filename
                    if name.startswith("__MACOSX/") or Path(name).name.startswith("."):
                        continue
                    if name.lower().endswith(".txt"):
                        raw = zf.read(info).decode("utf-8-sig", errors="replace")
                        sources.append((Path(name).name, raw))
        elif p.suffix.lower() == ".txt":
            sources.append((p.name, p.read_text(encoding="utf-8-sig", errors="replace")))

    return sources


def convert_exports(input_paths, output_dir, user_name: str | None = None) -> dict:
    """Convert one or more .txt files (or .zip archives) into chats.jsonl, messages.jsonl, and seed.json.

    Args:
        input_paths: Single path or iterable of paths (.txt, .zip, or directory of .txt files).
        output_dir: Destination directory where JSONL and seed.json will be written.
        user_name: Optional display name of the primary user ('ME'). If omitted, inferred
            from 'You'/'ME' or the sender appearing across the most chats.

    Returns:
        Summary dict with counts: {'chats': int, 'messages': int, 'people': int, 'me_name': str | None}.
    """
    sources = _collect_txt_sources(input_paths)
    raw_chats = []
    sender_chat_freq = Counter()
    sender_msg_freq = Counter()

    for fname, content in sources:
        msgs = parse_txt_messages(content)
        if not msgs:
            continue
        chat_name = _chat_name_from_filename(fname)
        raw_chats.append((chat_name, msgs))
        seen_in_chat = set()
        for m in msgs:
            s = m["sender"]
            sender_msg_freq[s] += 1
            if s not in seen_in_chat:
                sender_chat_freq[s] += 1
                seen_in_chat.add(s)

    # Determine which sender corresponds to ME
    me_key = None
    if user_name:
        me_key = user_name.strip().lower()
    else:
        for candidate in ("me", "you"):
            if any(s.lower() == candidate for s in sender_msg_freq):
                me_key = candidate
                break
        if me_key is None and sender_chat_freq:
            best_sender = max(
                sender_chat_freq.keys(),
                key=lambda s: (sender_chat_freq[s], sender_msg_freq[s]),
            )
            me_key = best_sender.lower()

    # Assign stable person IDs (P01, P02, ...) across all chats
    person_ids = {}
    next_p = 1

    def _get_sender_id(sender_name: str) -> str:
        nonlocal next_p
        norm = sender_name.strip().lower()
        if me_key and norm == me_key:
            return "ME"
        if norm not in person_ids:
            person_ids[norm] = f"P{next_p:02d}"
            next_p += 1
        return person_ids[norm]

    chats_out = []
    all_messages = []

    for c_idx, (chat_name, msgs) in enumerate(raw_chats, start=1):
        chat_id = f"C{c_idx:02d}"
        participants = []
        seen_pids = set()

        for m in msgs:
            sid = _get_sender_id(m["sender"])
            if sid not in seen_pids:
                participants.append(sid)
                seen_pids.add(sid)
            all_messages.append({
                "chat_id": chat_id,
                "sender_id": sid,
                "sender_name": m["sender"],
                "ts": m["ts"],
                "kind": "text",
                "body": m["body"],
                "quoted_id": None,
            })

        non_me_count = sum(1 for p in participants if p != "ME")
        chats_out.append({
            "chat_id": chat_id,
            "name": chat_name,
            "is_group": non_me_count > 1,
            "participants": participants,
        })

    # Sort messages chronologically and assign sequential message IDs
    all_messages.sort(key=lambda m: m["ts"])
    width = max(3, len(str(len(all_messages))))
    messages_out = []
    for m_idx, m in enumerate(all_messages, start=1):
        messages_out.append({
            "id": f"M{m_idx:0{width}d}",
            **m,
        })

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    with open(out_path / "chats.jsonl", "w", encoding="utf-8") as f:
        for c in chats_out:
            f.write(json.dumps(c, ensure_ascii=False) + "\n")

    with open(out_path / "messages.jsonl", "w", encoding="utf-8") as f:
        for m in messages_out:
            f.write(json.dumps(m, ensure_ascii=False) + "\n")

    seed_data = {"circles": {}, "organisations": [], "goals": []}
    (out_path / "seed.json").write_text(
        json.dumps(seed_data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    return {
        "chats": len(chats_out),
        "messages": len(messages_out),
        "people": len(person_ids),
        "me_name": user_name or me_key,
    }


def main():
    parser = argparse.ArgumentParser(description="Convert WhatsApp .txt/.zip exports to JSONL.")
    parser.add_argument("inputs", nargs="+", help="Input .txt or .zip file(s)")
    parser.add_argument("-o", "--output", required=True, help="Output directory")
    parser.add_argument("-u", "--user-name", default=None, help="User display name to map to ME")
    args = parser.parse_args()

    summary = convert_exports(args.inputs, args.output, user_name=args.user_name)
    print(json.dumps(summary))


if __name__ == "__main__":
    main()
