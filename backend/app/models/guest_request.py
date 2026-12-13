
from __future__ import annotations

from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base

if TYPE_CHECKING:
    from app.models.room import Room
    from app.models.task import Task


class GuestRequest(Base):
    __tablename__ = "guest_requests"

    __table_args__ = (
        CheckConstraint(
            "status IN ('received', 'processed', 'needs_review', 'failed')",
            name="check_guest_request_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    room_id: Mapped[int | None] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=True,
        index=True,
    )

    original_message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="received",
    )

    interpretation: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
    )

    review_reason: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    processed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    room: Mapped["Room | None"] = relationship(
        "Room",
        back_populates="guest_requests",
    )

    tasks: Mapped[list["Task"]] = relationship(
        "Task",
        back_populates="guest_request",
    )
