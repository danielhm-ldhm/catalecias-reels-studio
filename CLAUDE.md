# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Catalecias Reels System** — AI-powered content generation system for short-form video reels (Instagram, TikTok). Uses the **Agent Gateway Pattern**: the frontend submits tasks to the backend, which spawns a Claude Code agent subprocess with full tool access, streams progress via SSE, and renders results in real-time.

Full technical documentation → `docs/architecture.md`  
API reference → `docs/api.md`

---

## Architecture — Agent Gateway Pattern

```
Frontend (Next.js :3000)
    ↓ POST /api/tasks          → { prompt, allowed_tools }
Backend (FastAPI :8000)
    ↓ asyncio subprocess       → claude -p "..." --output-format stream-json --allowedTools ...
Claude Code Agent (local, authenticated with user's account)
    ↓ newline-delimited JSON   → events: system | assistant | user | raw | error | done
Backend (asyncio.Queue per task_id)
    ↓ GET /api/tasks/{id}/stream  → text/event-stream (SSE)
Frontend (EventSource)
    → renders live progress + final result
```

**Prerequisite:** `claude` CLI must be installed and authenticated (`claude auth login`) on the server running the backend.

---

## Common Commands

### Backend
```bash
cd backend && source .venv/bin/activate
uvicorn app.main:app --reload          # → http://localhost:8000
                                        # docs → http://localhost:8000/docs
pytest
pytest tests/path/to/test_file.py -k "test_name"
```

### Frontend
```bash
cd frontend
npm run dev      # → http://localhost:3000
npm run build
npm run lint
npm run test
```

### Test the agent directly
```bash
claude -p "tu prompt" \
  --output-format stream-json \
  --verbose \
  --include-partial-messages \
  --allowedTools "Read,Edit,Write,Bash"
```

---

## File Responsibilities

```
backend/app/main.py
  FastAPI app entry point. Registers CORS (allows :3000) and the tasks router.

backend/app/core/config.py
  pydantic-settings Settings class. Reads from backend/.env.
  Current fields: app_name, openai_api_key, database_url.

backend/app/models/task.py
  Pydantic models: CreateTaskRequest (prompt + allowed_tools),
  TaskResponse (id + status + created_at), TaskStatus enum.

backend/app/routers/tasks.py
  POST /api/tasks  → creates task_id, creates Queue, fires BackgroundTask.
  GET  /api/tasks/{id}/stream → StreamingResponse SSE from Queue.
  In-memory _tasks dict (ephemeral, not persisted).

backend/app/services/agent_runner.py
  _queues: dict[str, asyncio.Queue] — one Queue per active task.
  create_task_queue(task_id) — called before BackgroundTask is added.
  run_agent(task_id, prompt, allowed_tools) — spawns claude subprocess,
    reads stdout line-by-line, puts JSON events into Queue, puts "done" on exit.
  stream_events(task_id) — AsyncGenerator that yields from Queue until done/error,
    then deletes the Queue.

frontend/components/TaskRunner.tsx
  "use client" component. Manages form state, fires POST, opens EventSource,
  accumulates AgentEvent[], closes EventSource on done/error.
  EventItem renders each event with a label prefix.

frontend/lib/api.ts
  Generic apiFetch<T> helper. Throws on non-2xx. Used for non-SSE requests.

frontend/app/layout.tsx
  Root HTML shell with metadata. Lang set to "es".

agent/prompts/system.md
  System prompt injected into Claude Code sessions via -p or --system-prompt flag.
```

---

## Key Conventions

- SSE event `type` values: `system`, `assistant`, `user`, `raw`, `error`, `done`
- `allowed_tools` default: `["Read", "Edit", "Write", "Bash"]` — restrict per use case
- Queue is cleaned up by `stream_events()` after `done`/`error` — no manual cleanup needed
- Frontend connects directly to backend SSE (CORS configured for :3000 → :8000)
- Environment: `backend/.env` and `frontend/.env.local` — never commit these
- `_tasks` and `_queues` are in-memory; restart clears all state (acceptable for now)
