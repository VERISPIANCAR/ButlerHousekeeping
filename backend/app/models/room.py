
from __future__ import annotations

from datetime import date, datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Date, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base

if TYPE_CHECKING:
    from app.models.task import Task
    from app.models.guest_request import GuestRequest
    from app.models.event import Event
    from app.models.room_event_state import RoomEventState


class Room(Base):
    __tablename__ = "rooms"

    __table_args__ = (
        CheckConstraint(
            "status IN ('occupied', 'dirty', 'ready')",
            name="check_room_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    room_number: Mapped[str] = mapped_column(
        String(10),
        unique=True,
        nullable=False,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="ready",
    )

    guest_name: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    next_arrival_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    tasks: Mapped[list["Task"]] = relationship(
        "Task",
        back_populates="room",
    )

    guest_requests: Mapped[list["GuestRequest"]] = relationship(
        "GuestRequest",
        back_populates="room",
    )

    events: Mapped[list["Event"]] = relationship(
        "Event",
        back_populates="room",
    )

    event_state: Mapped["RoomEventState | None"] = relationship(
        "RoomEventState",
        back_populates="room",
        uselist=False,
    )
