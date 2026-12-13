from sqlalchemy import update
from sqlalchemy.orm import Session

from fastapi import HTTPException

from app.models import Room, Task
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.task import Task

def checkout_room(db: Session, room_id: int):
    room = db.get(Room, room_id)

    if room is None:
        raise HTTPException(
            status_code=404,
            detail="Room not found",
        )

    # Atomically change the room only if it is still occupied.
    result = db.execute(
        update(Room)
        .where(
            Room.id == room_id,
            Room.status == "occupied",
        )
        .values(
            status="dirty",
            guest_name=None,
        )
    )

    if result.rowcount != 1:
        raise HTTPException(
            status_code=409,
            detail="Only occupied rooms can be checked out.",
        )

    # Reload the room with its updated database values.
    db.expire(room)
    room = db.get(Room, room_id)

    # Create the corresponding cleaning task.
    cleaning_task = Task(
        room_id=room_id,
        task_type="cleaning",
        description=f"Clean and prepare Room {room.room_number}",
        status="pending",
    )

    db.add(cleaning_task)
    db.flush()

    return room, cleaning_task


def complete_task(db: Session, task_id: int) -> Task:
    task = db.query(Task).filter(Task.id == task_id).first()

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    if task.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail="Only tasks that are in progress can be completed"
        )

    if task.cleaner_id is None:
        raise HTTPException(
            status_code=409,
            detail="A cleaner must be assigned before completing a task"
        )

    # Mark the task as completed.
    task.status = "completed"
    task.completed_at = datetime.now(timezone.utc)

    # Only checkout-cleaning tasks can change room status.
    if task.task_type == "cleaning":
        # Check whether another cleaning task for this room
        # is still pending or in progress.
        other_active_task = (
            db.query(Task)
            .filter(
                Task.room_id == task.room_id,
                Task.task_type == "cleaning",
                Task.status.in_(["pending", "in_progress"]),
                Task.id != task.id
            )
            .first()
        )

        # Never overwrite an occupied room's status.
        if other_active_task is None and task.room.status == "dirty":
            task.room.status = "ready"

    db.flush()
    return task
