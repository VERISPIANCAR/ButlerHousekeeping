
from __future__ import annotations

from datetime import date, datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base

if TYPE_CHECKING:
    from app.models.room import Room
    from app.models.cleaner import Cleaner
    from app.models.guest_request import GuestRequest


class Task(Base):
    __tablename__ = "tasks"

    __table_args__ = (
        CheckConstraint(
            "task_type IN ('cleaning', 'guest_request')",
            name="check_task_type",
        ),
        CheckConstraint(
            "status IN ('pending', 'in_progress', 'completed')",
            name="check_task_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=False,
        index=True,
    )

    cleaner_id: Mapped[int | None] = mapped_column(
        ForeignKey("cleaners.id"),
        nullable=True,
        index=True,
    )

    guest_request_id: Mapped[int | None] = mapped_column(
        ForeignKey("guest_requests.id"),
        nullable=True,
        index=True,
    )

    task_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    room: Mapped["Room"] = relationship(
        "Room",
        back_populates="tasks",
    )

    cleaner: Mapped["Cleaner | None"] = relationship(
        "Cleaner",
        back_populates="tasks",
    )

    guest_request: Mapped["GuestRequest | None"] = relationship(
        "GuestRequest",
        back_populates="tasks",
    )

    @property
    def is_arrival_priority(self) -> bool:
        return (
            self.task_type == "cleaning"
            and self.status != "completed"
            and self.room.next_arrival_date == date.today()
        )
