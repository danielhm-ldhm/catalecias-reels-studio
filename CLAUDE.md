# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Catalecias Reels System** — AI-powered content generation system that creates and/or edits short-form video reels (Instagram, TikTok, etc.). The project is in early setup; no code exists yet.

## Architecture

Monorepo split into two main layers:

- **`backend/`** — Python API (FastAPI) handling AI generation logic, video processing, and external integrations
- **`frontend/`** — Next.js (TypeScript) dashboard for managing content, reviewing generated reels, and scheduling

## Common Commands

### Backend (Python / FastAPI)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

uvicorn app.main:app --reload          # Dev server (port 8000)
pytest                                  # Run all tests
pytest tests/path/to/test_file.py -k "test_name"  # Single test
```

### Frontend (Next.js)
```bash
cd frontend
npm install

npm run dev      # Dev server (port 3000)
npm run build    # Production build
npm run lint     # ESLint check
npm run test     # Jest tests
```

## Key Conventions

- Backend: follow FastAPI project layout with `app/routers/`, `app/services/`, `app/models/`
- Frontend: use App Router (`app/`) with server components by default; client components only when needed
- AI generation logic lives in `backend/app/services/` — keep it decoupled from HTTP routing
- Environment variables: `backend/.env` and `frontend/.env.local` (never commit these)
