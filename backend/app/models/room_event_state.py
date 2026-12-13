
from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base

if TYPE_CHECKING:
    from app.models.room import Room
    from app.models.event import Event


class RoomEventState(Base):
    __tablename__ = "room_event_state"

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id"),
        primary_key=True,
    )

    latest_event_id: Mapped[str] = mapped_column(
        ForeignKey("events.event_id"),
        nullable=False,
    )

    latest_occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    room: Mapped["Room"] = relationship(
        "Room",
        back_populates="event_state",
    )

    latest_event: Mapped["Event"] = relationship(
        "Event",
        foreign_keys=[latest_event_id],
        back_populates="latest_for_room_state",
    )
