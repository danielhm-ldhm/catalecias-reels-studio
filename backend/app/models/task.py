from pydantic import BaseModel
from enum import Enum
from datetime import datetime


class TaskStatus(str, Enum):
    running = "running"
    done = "done"
    error = "error"


class CreateTaskRequest(BaseModel):
    prompt: str
    allowed_tools: list[str] = ["Read", "Edit", "Write", "Bash"]


class TaskResponse(BaseModel):
    id: str
    status: TaskStatus
    created_at: datetime
