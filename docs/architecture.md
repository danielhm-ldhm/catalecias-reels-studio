# Arquitectura — Catalecias Reels System

## Patrón: Agent Gateway

El sistema implementa el **Agent Gateway Pattern**: un backend actúa como gateway entre el cliente y un agente IA con herramientas completas, transmitiendo el progreso en tiempo real.

```
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND  Next.js :3000                                        │
│                                                                 │
│  TaskRunner.tsx                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  1. form submit → POST /api/tasks { prompt }             │  │
│  │  2. recibe { id }                                        │  │
│  │  3. EventSource → GET /api/tasks/{id}/stream             │  │
│  │  4. renderiza eventos en tiempo real                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────┬──────────┘
                       │ HTTP POST                     │ SSE
                       ▼                              │ (text/event-stream)
┌─────────────────────────────────────────────────────┼──────────┐
│  BACKEND  FastAPI :8000                             │          │
│                                                     │          │
│  routers/tasks.py                                   │          │
│  ┌─────────────────────────────────────────────┐    │          │
│  │  POST /api/tasks                            │    │          │
│  │    → crea task_id                           │    │          │
│  │    → crea asyncio.Queue en agent_runner     │    │          │
│  │    → lanza run_agent() como BackgroundTask  │    │          │
│  │    → retorna { id, status, created_at }     │    │          │
│  │                                             │    │          │
│  │  GET /api/tasks/{id}/stream                 │────┘          │
│  │    → StreamingResponse (SSE)                               │
│  │    → consume asyncio.Queue del task_id                     │
│  └─────────────────────────────────────────────┘              │
│                                                                │
│  services/agent_runner.py                                      │
│  ┌─────────────────────────────────────────────┐              │
│  │  asyncio.Queue por task_id                  │              │
│  │  asyncio.create_subprocess_exec(claude CLI) │              │
│  │  lee stdout línea a línea (JSON)            │              │
│  │  put() en la Queue                          │              │
│  │  put({"type":"done"}) al terminar           │              │
│  └──────────────────────┬──────────────────────┘              │
└─────────────────────────┼──────────────────────────────────────┘
                          │ subprocess
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│  CLAUDE CODE CLI  (cuenta local del usuario)                    │
│                                                                 │
│  claude -p "..." --output-format stream-json                    │
│          --verbose --include-partial-messages                   │
│          --allowedTools "Read,Edit,Write,Bash"                  │
│                                                                 │
│  Herramientas disponibles:                                      │
│  • Read   — leer archivos del proyecto                          │
│  • Edit   — editar archivos existentes                          │
│  • Write  — crear archivos nuevos                               │
│  • Bash   — ejecutar comandos de terminal                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## Flujo de datos detallado

### 1. Creación de tarea

```
POST /api/tasks
Body: { "prompt": "string", "allowed_tools": ["Read","Edit","Write","Bash"] }

→ task_id = uuid4()
→ _queues[task_id] = asyncio.Queue()
→ BackgroundTasks.add_task(run_agent, task_id, prompt, allowed_tools)

Response 200:
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "running",
  "created_at": "2026-07-18T10:00:00"
}
```

### 2. Streaming SSE

```
GET /api/tasks/{task_id}/stream
Accept: text/event-stream

→ consume asyncio.Queue hasta recibir type "done" o "error"
→ cada evento se serializa como:

data: {"type": "assistant", "content": "Analizando el proyecto..."}\n\n
data: {"type": "user", "content": "<tool_result>..."}\n\n
data: {"type": "done"}\n\n
```

### 3. Cierre de conexión

Al recibir `type: "done"` o `type: "error"`:
- El frontend cierra el `EventSource`
- El backend elimina `_queues[task_id]`
- El proceso `claude` CLI ya habrá terminado

---

## Esquema de eventos SSE

Eventos emitidos por el Claude Code CLI (`--output-format stream-json`) y forwarded por el backend:

| `type`      | Descripción                                              | Campos relevantes         |
|-------------|----------------------------------------------------------|---------------------------|
| `system`    | Información inicial de la sesión Claude Code             | `content`, `session_id`   |
| `assistant` | Texto generado por Claude (puede ser parcial)            | `content`                 |
| `user`      | Resultado de una herramienta (output de bash, contenido de archivo, etc.) | `content` |
| `raw`       | Línea de stdout que no pudo parsearse como JSON          | `content`                 |
| `error`     | Error del proceso (stderr o excepción Python)            | `content`                 |
| `done`      | Señal de fin de tarea — el frontend debe cerrar EventSource | —                      |

---

## Estructura de archivos

```
catalecias-reels-system/
│
├── CLAUDE.md                        ← Contexto para Claude Code (este repo)
├── README.md                        ← Setup y uso para desarrolladores
├── .gitignore
│
├── docs/
│   └── architecture.md              ← Este archivo
│
├── agent/
│   └── prompts/
│       └── system.md                ← System prompt inyectado al agente
│
├── backend/                         ← FastAPI (Python)
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py                  ← App entry: CORS + registro de routers
│       ├── core/
│       │   └── config.py            ← Settings via pydantic-settings (.env)
│       ├── models/
│       │   └── task.py              ← CreateTaskRequest, TaskResponse, TaskStatus
│       ├── routers/
│       │   └── tasks.py             ← POST /api/tasks · GET /api/tasks/{id}/stream
│       └── services/
│           └── agent_runner.py      ← Subprocess Claude CLI + asyncio.Queue store
│
└── frontend/                        ← Next.js App Router (TypeScript)
    ├── package.json
    ├── tsconfig.json
    ├── .env.local.example
    ├── app/
    │   ├── layout.tsx               ← Root layout (HTML, metadata)
    │   └── page.tsx                 ← Página principal — monta TaskRunner
    ├── components/
    │   └── TaskRunner.tsx           ← Form + EventSource + render de eventos
    └── lib/
        └── api.ts                   ← apiFetch<T>: helper genérico fetch → backend
```

---

## Decisiones de diseño

### asyncio.Queue (in-memory) en lugar de Redis/broker
Las tareas son efímeras y de corta duración. Una Queue por proceso es suficiente para desarrollo y para producción con un solo servidor. Si se necesita escalar horizontalmente o persistir tareas entre reinicios, migrar a Redis Streams.

### BackgroundTasks de FastAPI en lugar de Celery/worker
El subprocess del CLI es I/O-bound (espera stdout del proceso hijo). `asyncio` maneja esto eficientemente sin necesidad de un worker externo. Celery agregaría complejidad innecesaria para esta etapa.

### SSE en lugar de WebSockets
La comunicación es unidireccional: servidor → cliente. SSE es más simple, usa HTTP estándar, no requiere librería adicional en el frontend (`EventSource` es nativo del browser), y reconecta automáticamente ante caídas de red.

### Claude Code CLI en lugar de Anthropic SDK directo
El CLI usa la cuenta personal del usuario (OAuth via `claude auth login`) y expone capacidades completas de agente (bash, file system, multi-turn). El SDK de Anthropic requeriría una API key y reimplementar el loop de herramientas.

### allowed_tools por request
Cada tarea puede especificar qué herramientas puede usar el agente. Esto permite crear endpoints especializados (solo generación de texto, sin bash) sin cambiar la arquitectura central.
