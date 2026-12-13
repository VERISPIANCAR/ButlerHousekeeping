
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


RoomStatus = Literal["occupied", "dirty", "ready"]


class RoomRead(BaseModel):
    id: int
    room_number: str
    status: RoomStatus
    guest_name: str | None
    next_arrival_date: date | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskSummary(BaseModel):
    id: int
    task_type: Literal["cleaning", "guest_request"]
    description: str
    status: Literal["pending", "in_progress", "completed"]
    cleaner_id: int | None
    created_at: datetime
    completed_at: datetime | None
    is_arrival_priority: bool = False

    model_config = ConfigDict(from_attributes=True)


class RoomDetail(RoomRead):
    tasks: list[TaskSummary] = Field(default_factory=list)
