# Catalecias Reels System

Sistema de generación de contenido con IA para reels de video (Instagram, TikTok).

Implementa el **Agent Gateway Pattern**: el frontend envía tareas al backend, que las procesa usando un agente Claude Code con herramientas completas (archivos, bash, edición de código), transmitiendo el progreso en tiempo real vía SSE.

---

## Requisitos previos

- Python 3.11+
- Node.js 20+
- [Claude Code CLI](https://claude.ai/code) instalado y autenticado

```bash
# Verificar que Claude Code está disponible
claude --version

# Autenticar con tu cuenta (solo la primera vez)
claude auth login
```

---

## Configuración inicial

### 1. Variables de entorno

```bash
cp backend/.env.example backend/.env
# Editar backend/.env si es necesario

cp frontend/.env.local.example frontend/.env.local
# Editar si el backend corre en un puerto distinto
```

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Mac/Linux
pip install -r requirements.txt
```

### 3. Frontend

```bash
cd frontend
npm install
```

---

## Levantar el proyecto

Dos terminales:

**Terminal 1 — Backend**
```bash
cd backend && source .venv/bin/activate
uvicorn app.main:app --reload
# API → http://localhost:8000
# Docs → http://localhost:8000/docs
```

**Terminal 2 — Frontend**
```bash
cd frontend && npm run dev
# App → http://localhost:3000
```

---

## Uso del agente

Desde el frontend (`http://localhost:3000`):
1. Escribe una tarea en el formulario (ej: _"Crea un script de reel para un producto de belleza"_)
2. Haz clic en **Ejecutar agente**
3. El agente Claude Code procesa la tarea con acceso a archivos y bash
4. El progreso aparece en tiempo real (streaming SSE)

### Test directo del agente desde terminal

```bash
claude -p "tu prompt" \
  --output-format stream-json \
  --verbose \
  --include-partial-messages \
  --allowedTools "Read,Edit,Write,Bash"
```

---

## Comandos útiles

```bash
# Backend — tests
pytest
pytest tests/path/test_file.py -k "test_name"

# Frontend — build y lint
npm run build
npm run lint
npm run test
```

---

## Arquitectura

```
frontend/components/TaskRunner.tsx   → form + EventSource
backend/app/routers/tasks.py         → POST /api/tasks, GET /api/tasks/{id}/stream
backend/app/services/agent_runner.py → asyncio subprocess del claude CLI
agent/prompts/system.md              → system prompt del agente
```