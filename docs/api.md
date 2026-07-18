# API Reference — Backend (FastAPI :8000)

## Health

### `GET /health`

Verifica que el servidor está activo.

**Response**
```json
{ "status": "ok" }
```

---

## Tasks

### `POST /api/tasks`

Crea una nueva tarea y lanza el agente Claude Code en segundo plano.

**Request body**
```json
{
  "prompt": "string (requerido)",
  "allowed_tools": ["Read", "Edit", "Write", "Bash"]
}
```

| Campo           | Tipo       | Default                          | Descripción                              |
|-----------------|------------|----------------------------------|------------------------------------------|
| `prompt`        | `string`   | —                                | Instrucción para el agente               |
| `allowed_tools` | `string[]` | `["Read","Edit","Write","Bash"]` | Herramientas que el agente puede usar    |

**Herramientas válidas**

| Herramienta | Capacidad                          |
|-------------|------------------------------------|
| `Read`      | Leer archivos del sistema de archivos |
| `Edit`      | Editar archivos existentes          |
| `Write`     | Crear archivos nuevos               |
| `Bash`      | Ejecutar comandos de terminal       |

**Response `200`**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "running",
  "created_at": "2026-07-18T10:00:00"
}
```

| Campo        | Tipo     | Descripción                           |
|--------------|----------|---------------------------------------|
| `id`         | `string` | UUID de la tarea — usar en el stream  |
| `status`     | `string` | `running` \| `done` \| `error`        |
| `created_at` | `string` | ISO 8601 UTC                          |

---

### `GET /api/tasks/{task_id}/stream`

Stream SSE de eventos del agente. Conectar con `EventSource` desde el frontend.

**Headers de respuesta**
```
Content-Type: text/event-stream
Cache-Control: no-cache
X-Accel-Buffering: no
```

**Formato de eventos**

Cada evento es una línea con el prefijo `data:` seguida de JSON, terminada con `\n\n`:

```
data: {"type": "system", "content": "...", "session_id": "..."}\n\n
data: {"type": "assistant", "content": "Analizando el archivo..."}\n\n
data: {"type": "user", "content": "<resultado de herramienta>"}\n\n
data: {"type": "done"}\n\n
```

**Tipos de evento**

| `type`      | Cuándo ocurre                                            | Acción en el cliente              |
|-------------|----------------------------------------------------------|-----------------------------------|
| `system`    | Al inicio de la sesión                                   | Ignorar o mostrar info de sesión  |
| `assistant` | Cada fragmento de texto generado por Claude              | Acumular y mostrar                |
| `user`      | Resultado de una herramienta ejecutada                   | Mostrar como "Tool result"        |
| `raw`       | Línea de stdout no parseable como JSON                   | Mostrar como output crudo         |
| `error`     | Error en el proceso del agente                           | Mostrar error, cerrar EventSource |
| `done`      | Tarea finalizada (siempre es el último evento)           | Cerrar EventSource                |

**Ejemplo de uso desde el frontend**
```typescript
const es = new EventSource(`http://localhost:8000/api/tasks/${taskId}/stream`);

es.onmessage = (ev) => {
  const event = JSON.parse(ev.data);
  if (event.type === "done" || event.type === "error") {
    es.close();
  }
  // procesar evento
};
```

---

## Docs interactivos

Con el backend corriendo:
- Swagger UI → `http://localhost:8000/docs`
- ReDoc → `http://localhost:8000/redoc`
