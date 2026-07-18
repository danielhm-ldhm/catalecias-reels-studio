import json
import uuid
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import StreamingResponse

from app.models.task import CreateTaskRequest, TaskResponse, TaskStatus
from app.services import agent_runner

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

_tasks: dict[str, dict] = {}


@router.post("", response_model=TaskResponse)
async def create_task(body: CreateTaskRequest, background_tasks: BackgroundTasks):
    task_id = str(uuid.uuid4())
    _tasks[task_id] = {
        "id": task_id,
        "status": TaskStatus.running,
        "created_at": datetime.utcnow(),
    }

    agent_runner.create_task_queue(task_id)
    background_tasks.add_task(
        agent_runner.run_agent,
        task_id,
        body.prompt,
        body.allowed_tools,
    )

    return TaskResponse(**_tasks[task_id])


@router.get("/{task_id}/stream")
async def stream_task(task_id: str):
    async def event_generator():
        async for event in agent_runner.stream_events(task_id):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
