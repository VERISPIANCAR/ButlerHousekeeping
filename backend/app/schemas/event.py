
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


EventType = Literal["checkin", "checkout"]
EventProcessingStatus = Literal["accepted", "stale", "rejected"]


class BookingEventCreate(BaseModel):
    event_id: str = Field(min_length=1, max_length=255)
    event_type: EventType
    room_number: str = Field(min_length=1, max_length=20)
    occurred_at: datetime
    guest_name: str | None = Field(default=None, max_length=150)

    @field_validator("occurred_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("occurred_at must include a timezone")
        return value


class BookingEventRead(BaseModel):
    event_id: str
    room_id: int | None
    event_type: EventType
    occurred_at: datetime
    received_at: datetime
    processing_status: EventProcessingStatus
    processing_message: str | None

    model_config = ConfigDict(from_attributes=True)


class BookingEventResponse(BaseModel):
    message: str
    duplicate: bool = False
    event: BookingEventRead
