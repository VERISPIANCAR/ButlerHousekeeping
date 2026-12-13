
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


TaskType = Literal["cleaning", "guest_request"]

TaskStatus = Literal["pending", "in_progress", "completed"]


class TaskCreate(BaseModel):
    room_id: int = Field(gt=0)
    task_type: Literal["guest_request"]
    description: str = Field(min_length=3, max_length=2000)


class TaskAssignment(BaseModel):
    cleaner_id: int = Field(gt=0)


class TaskRead(BaseModel):
    id: int
    room_id: int
    cleaner_id: int | None
    guest_request_id: int | None
    task_type: TaskType
    description: str
    status: TaskStatus
    created_at: datetime
    completed_at: datetime | None
    is_arrival_priority: bool = False

    model_config = ConfigDict(from_attributes=True)
