
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    JSON,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base

if TYPE_CHECKING:
    from app.models.room import Room
    from app.models.room_event_state import RoomEventState


class Event(Base):
    __tablename__ = "events"

    __table_args__ = (
        CheckConstraint(
            "event_type IN ('checkin', 'checkout')",
            name="check_event_type",
        ),
        CheckConstraint(
            "processing_status IN ('accepted', 'stale', 'rejected')",
            name="check_event_processing_status",
        ),
    )

    event_id: Mapped[str] = mapped_column(
        String(100),
        primary_key=True,
    )

    room_id: Mapped[int | None] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=True,
        index=True,
    )

    event_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    processing_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="accepted",
    )

    processing_message: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    raw_payload: Mapped[dict[str, Any] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    room: Mapped["Room | None"] = relationship(
        "Room",
        back_populates="events",
    )

    latest_for_room_state: Mapped["RoomEventState | None"] = relationship(
        "RoomEventState",
        foreign_keys="RoomEventState.latest_event_id",
        back_populates="latest_event",
        uselist=False,
    )
