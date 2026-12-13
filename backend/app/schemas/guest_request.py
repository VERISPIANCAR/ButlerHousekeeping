
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


GuestRequestStatus = Literal[
    "received",
    "processed",
    "needs_review",
    "failed"
]


class GuestRequestCreate(BaseModel):
    room_id: int | None = Field(default=None, gt=0)
    original_message: str = Field(min_length=3, max_length=2000)


class GuestRequestRead(BaseModel):
    id: int
    room_id: int | None
    original_message: str
    status: GuestRequestStatus
    interpretation: dict[str, Any] | None
    review_reason: str | None
    created_at: datetime
    processed_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
