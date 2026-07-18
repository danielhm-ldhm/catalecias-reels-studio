import asyncio
import json
from typing import AsyncGenerator

_queues: dict[str, asyncio.Queue] = {}


def create_task_queue(task_id: str) -> None:
    _queues[task_id] = asyncio.Queue()


async def run_agent(task_id: str, prompt: str, allowed_tools: list[str]) -> None:
    queue = _queues.get(task_id)
    if not queue:
        return

    cmd = [
        "claude", "-p", prompt,
        "--output-format", "stream-json",
        "--verbose",
        "--include-partial-messages",
        "--allowedTools", ",".join(allowed_tools),
    ]

    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )

        async for raw in proc.stdout:
            line = raw.decode().strip()
            if not line:
                continue
            try:
                await queue.put(json.loads(line))
            except json.JSONDecodeError:
                await queue.put({"type": "raw", "content": line})

        await proc.wait()

        if proc.returncode != 0:
            stderr = await proc.stderr.read()
            await queue.put({"type": "error", "content": stderr.decode()})

    except Exception as exc:
        await queue.put({"type": "error", "content": str(exc)})
    finally:
        await queue.put({"type": "done"})


async def stream_events(task_id: str) -> AsyncGenerator[dict, None]:
    queue = _queues.get(task_id)
    if not queue:
        yield {"type": "error", "content": "Task not found"}
        return

    while True:
        event = await queue.get()
        yield event
        if event.get("type") in ("done", "error"):
            _queues.pop(task_id, None)
            break
