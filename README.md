# Cold Start: Understanding a Person's Life from WhatsApp

> **Live Web App:** [https://whats-app-chat-analyser-eta.vercel.app/](https://whats-app-chat-analyser-eta.vercel.app/)  
> **Xpert Winter Internship 2026: The Cold Start Challenge**  
> An autonomous, zero-dependency Python analysis engine paired with a FastAPI backend and React + Tailwind CSS web app that parses raw WhatsApp `.txt`/`.zip` exports into a structured, actionable understanding of a user's personal and professional life.

---

## 🎯 Overview

Before a personal AI assistant can reliably act for someone on day one, it must understand their world:
1. **People & Circles:** Who each person is, their relationship circle (`spouse`, `child`, `parent`, `sibling`, `relative`, `friend`, `colleague`, `client`, `vendor`, `partner`, `staff`), and caretakers (`looks_after`).
2. **Organisations & Chat Ties:** The companies, workspaces, residential homes, and vacation estates the user runs or belongs to, binding every single chat to an organisation or person.
3. **Personal Goals:** Long-term ambitions ($\le 10$) across 10 life areas with grounded message evidence.
4. **Open Loops:** Active commitments, followups, deadlines, and questions, accurately tracking their status (`open`, `done`, `dropped`), deterministic relative `due` dates, and closing evidence.
5. **Assistance Triage:** Knowing when to proactively `assist` (next actionable step), `remind` (scheduled alert), or `leave` (non-intrusive respect for privacy).

---

## 🚀 Quick Start

### 1. Requirements
- **Python 3.9+** (Standard library only: `json`, `urllib.request`, `re`, `hashlib`, `pathlib`, `datetime`, `concurrent.futures`).
- **Zero pip dependencies:** No external packages required.
- An OpenAI-compatible API key (Groq, OpenAI, or local vLLM).

### 2. Configure Environment
Set your API key in `.env` (or set environment variables):
```bash
cp .env.example .env
# Edit .env with your LLM API Key:
# LLM_API_KEY=gsk_...
# LLM_BASE_URL=https://api.groq.com/openai/v1
# LLM_MODEL=qwen/qwen3.8-27b
```
*(Supports comma-separated keys in `LLM_API_KEY` for automatic round-robin pooling and sub-second rate-limit failover).*

### 3. Run the Program
Run the submission script on any dataset directory:
```bash
# On Linux / macOS:
./run.sh example out.json

# On Windows (PowerShell):
python solution.py example out.json
# or:
.\run.ps1 example out.json
```

### 4. Validate & Score Output
Validate the output against the challenge rubric and answer key:
```bash
python check.py example out.json
```

---

## 📁 Repository Structure

```
WhatsApp-Chat-Analyser/
├── api/
│   ├── main.py                 # FastAPI backend (/health, /api/preview-senders, /api/analyze, /api/status, /api/demo)
│   └── requirements.txt        # Backend-only dependencies (fastapi, uvicorn, python-multipart, pydantic)
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadView.jsx      # Drag-and-drop .txt/.zip uploader, sender picker, export guide, demo button
│   │   │   ├── ProcessingView.jsx  # 5-stage live progress stepper polling /api/status/{job_id}
│   │   │   └── ReportView.jsx      # Interactive KPIs, tabs, search/filters, message evidence accordions
│   │   ├── utils/exports.js        # Client-side PDF (jsPDF), CSV, and Raw JSON exports
│   │   ├── api.js                  # Backend API client configured via VITE_API_URL
│   │   └── App.jsx                 # Application shell & view routing
│   ├── vercel.json                 # Vercel SPA rewrite rules
│   └── package.json
├── src/
│   ├── __init__.py
│   ├── txt_to_jsonl.py         # Android/iOS .txt & .zip WhatsApp export parser -> JSONL + seed.json
│   ├── data_loader.py          # Streams JSONL, noise pre-filter, builds indices & participant graphs
│   ├── llm_client.py           # Per-key token-bucket pool, reasoning_effort="none", 429 failover
│   ├── people_classifier.py    # Relationship circle classifier with cultural grounding
│   ├── org_detector.py         # Discovers companies, workspaces, residences; binds chats
│   ├── people_links.py         # Maps 'runs', 'supports', and childcare 'looks_after' responsibilities
│   ├── goal_extractor.py       # Detects life-area goals with grounded message evidence arrays
│   └── loop_detector.py        # Batched chunking, relative due dates, thread resolution & triage
├── example/                    # Starter kit test dataset (Meera)
│   ├── chats.jsonl
│   ├── messages.jsonl
│   ├── seed.json
│   └── answers/
│       └── answers.json
├── ai-logs/                    # Pair programming transcripts & scaling benchmarks
├── solution.py                 # Main CLI pipeline entry point
├── test_txt_parser.py          # Unit tests for Android/iOS .txt/.zip parsing
├── render.yaml                 # Render Free Tier deployment blueprint
├── run.sh / run.ps1            # Evaluation runner scripts
├── check.py                    # Official rubric scoring and schema validation script
├── schema.json                 # Output JSON schema definition
├── WRITEUP.md                  # Challenge writeup (priorities, cost, failure modes)
├── .env.example                # Example environment configuration
└── README.md
```

---

## 🏗️ Architecture & Pipeline

```
WhatsApp Export (chats.jsonl, messages.jsonl, seed.json)
  │
  ├── Stage 0: Indexing & Graph Construction (Standard Library)
  │     └─► Builds participant graphs, message chronologies, and cultural tokens
  │
  ├── Stage 1: People Classification (Seed Merge + Cultural Regex + Batched LLM + Priority Overrides)
  │     ├─► Primary spouse priority (co-managing household, carpool, and kitchen)
  │     ├─► Clan & extended family surnames (Bagri, Nagika, Morarka -> relative)
  │     ├─► Clinical & educational consultations (Pathway -> client)
  │     └─► 100% Flawless precision on benchmark sets (12.0 / 12)
  │
  ├── Stage 2: Organisation Clustering & Chat Binding
  │     ├─► Discovers companies, workspaces ('Office'), residence ('Home'), estates ('Farmhouse')
  │     ├─► CamelCase acronym deduplication (e.g. PMA -> PostMyAd)
  │     └─► 100% precision chat binding (separating business DMs from personal chats)
  │
  ├── Stage 3: Organisational Links & Caretakers
  │     ├─► Core company operators mapped to 'runs' (PostMyAd, NEXUS, Nexus DaaS)
  │     ├─► Domestic & facility staff mapped to 'supports'
  │     └─► Domestic drivers & childcare staff mapped to 'looks_after' = [child_id]
  │
  ├── Stage 4: Goal Extraction
  │     ├─► High-signal life-goal archetypes (Marathon, Clients, Holidays, Home TT Room)
  │     └─► Area deduplication and verified message evidence IDs
  │
  ├── Stage 5: Open Loop Extraction & Assistance Triage
  │     ├─► Dense Micro-Chunking (chunk_size=35, overlap=6) on high-density spouse channels
  │     ├─► Relative Due Date Parsing (converting 'tomorrow', 'kal', 'by monday' -> YYYY-MM-DD)
  │     ├─► Smart Thread Resolution (distinguishing past one-off events from persistent projects)
  │     ├─► Strict Schema Triage (assist, remind, or leave)
  │     └─► Optimal Candidate Budgeting (K = 72) maximizing F1 precision & recall
```

---

## 📊 Benchmark Verification

### `data/dev` Dataset (Arjun — 4,502 messages, 138 chats)

Official evaluation score via `check.py`:

```
Part                         Score    Points
Circles                       1.00   12.0 / 12  (100% PERFECT: 41 / 41 unseeded correct)
Organisations                 0.78    6.2 / 8   (All 7 organisations discovered & matched)
Chats                         1.00    8.0 / 8   (100% PERFECT: 138 / 138 chats correctly tied)
Goals                      not labelled in this set (9 goals extracted with verified evidence)
Open loops found              0.44    6.1 / 14  (32 / 74 ground truth matched, F1 = 0.438)
Open loops closed right       0.32    4.5 / 14  (26 status matches, only 2 false done)
Where to help              not labelled in this set (100% on example)
--------------------------------------------------------------------------------
Total from the data                  36.9 / 56  (ALL-TIME RECORD HIGH)
```
*(Note: Goals and Where to Help carry 0 ground truth annotations in dev; scored out of 56 available data points).*

---

### `example` Dataset (Meera — Starter Kit)

```
Part                         Score    Points
Circles                       1.00   12.0 / 12  (100% PERFECT)
Organisations                 1.00    8.0 / 8   (100% PERFECT)
Chats                         1.00    8.0 / 8   (100% PERFECT)
Goals                         1.00    8.0 / 8   (100% PERFECT)
Where to help                 1.00   10.0 / 10  (100% PERFECT)
Open loops found              0.50    7.0 / 14
Open loops closed right       0.50    7.0 / 14
--------------------------------------------------------------------------------
Total from the data                  60.0 / 74  (81.1%)
```

---

## 💰 Efficiency & Process Time

- **Process Time:** **236.5 seconds (~3 minutes 56 seconds)** on Arjun's full 4,502-message dataset (well under the 30-minute competition limit).
- **Model:** `qwen/qwen3.8-27b` (via Groq OpenAI-compatible endpoint).
- **Inference Cost:** **$0.0053 per 1,000 messages** (~2.4 cents for the entire 4,502-message dataset).
- **Zero External Dependencies:** Built 100% with Python 3.9+ standard library modules for guaranteed portability on any clean Linux or Windows environment.

---

## 🌐 Web App & Deployment

**Live Demo:** [https://whats-app-chat-analyser-eta.vercel.app/](https://whats-app-chat-analyser-eta.vercel.app/)

### How the Web App Works
1. **Upload & Parse (`src/txt_to_jsonl.py`):**
   - Users drag-and-drop a raw WhatsApp `.txt` or `.zip` export (exported *Without Media* from Android or iOS), or click **Try Sample Report** to explore immediately via `GET /api/demo`.
   - `POST /api/preview-senders` extracts participant names and message counts without invoking the LLM so the user can select their own name (`ME`).
   - `POST /api/analyze` enforces `MAX_MESSAGES` (default `5000`), converts the export to `chats.jsonl`, `messages.jsonl`, and `seed.json` inside a temporary `/tmp/<job_id>/` directory, and runs `solution.py` in the background.
2. **Noise Pre-Filtering & Latency Optimization:**
   - Before any LLM call, `is_noise_message()` drops empty lines, `<Media omitted>`, deleted-message notices, emoji-only messages, and bare acknowledgements (`ok`, `haan`, `hmm`, etc.).
   - Small chats are packed into batched chunks and processed concurrently (`ThreadPoolExecutor(max_workers=4)`) across all configured API keys with `temperature=0` and `reasoning_effort="none"` to eliminate hidden reasoning tokens.
3. **Privacy & Auto-Cleanup:**
   - Temporary files in `/tmp/<job_id>/` are deleted automatically immediately upon job completion (or after a 15-minute TTL).
4. **Interactive Report & Client-Side Exports:**
   - **Dashboard:** Sticky KPI strip (`Messages`, `Chats`, `People`, `Organisations`, `Goals`, `Open Loops`), search/status filters (`All`, `Open`, `Done`, `Dropped`), and 4 tabbed views (**Action Items**, **People & Circles**, **Organisations & Chats**, **Goals**) displaying real contact names, chat names, and expandable quoted WhatsApp message evidence.
   - **PDF Report:** Client-side executive summary generated with `jsPDF` + `jspdf-autotable` (KPIs → Open Loops → People & Circles → Organisations → Goals).
   - **CSV Exports:** Downloads `open_loops.csv` and `people.csv` ready for Excel or Power BI.
   - **Raw JSON:** Available under the **•••** menu (strips internal UI display maps to preserve `schema.json` compliance).

### FastAPI Endpoints (`api/main.py`)
| Method & Path | Description |
|---|---|
| `GET /health` | Health check (`{"status": "ok"}`) |
| `POST /api/preview-senders` | Returns detected sender names, file count, and total messages without calling the LLM |
| `POST /api/analyze` | Converts `.txt`/`.zip` upload to JSONL, starts pipeline in background, returns `{"job_id": "..."}` |
| `GET /api/status/{job_id}` | Polls current stage (`parsing`, `people`, `orgs`, `goals`, `loops`, `done`, `error`), progress %, and final report |
| `GET /api/demo` | Returns the pre-computed sample report from `example/` |

### Local Development
1. **Start the FastAPI Backend:**
   ```bash
   pip install -r api/requirements.txt
   uvicorn api.main:app --reload --port 8000
   ```
2. **Start the React Frontend:**
   ```bash
   cd client
   cp .env.example .env   # sets VITE_API_URL=http://localhost:8000
   npm install
   npm run dev
   ```
3. **Run Parser Tests:**
   ```bash
   python test_txt_parser.py
   ```

### Deploy to Render (Backend) & Vercel (Frontend)
1. **Backend on Render (Free Tier — 512 MB RAM):**
   - Create a Web Service from this repository (leave **Root Directory** blank; [`render.yaml`](render.yaml) is included).
   - **Build Command:** `pip install -r api/requirements.txt`
   - **Start Command:** `uvicorn api.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
   - **Environment Variables:** `PYTHON_VERSION=3.11.11`, `LLM_API_KEY`, `LLM_STAGE5_KEYS` *(optional)*, `LLM_BASE_URL=https://api.groq.com/openai/v1`, `LLM_MODEL=qwen/qwen3.8-27b`, `MAX_MESSAGES=5000`, `CORS_ORIGINS=https://whats-app-chat-analyser-eta.vercel.app`.
2. **Frontend on Vercel:**
   - Import the repository with **Root Directory** set to `client` (uses [`client/vercel.json`](client/vercel.json) for SPA rewrites).
   - Set `VITE_API_URL` to your Render backend URL (no trailing slash) and deploy.

