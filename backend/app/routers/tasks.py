
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, select
from sqlalchemy.orm import Session, selectinload

from app.services.housekeeping import complete_task
from app.database.session import get_db
from app.models import Task, Room, Cleaner
from app.schemas.task import (
    TaskCreate,
    TaskAssignment,
    TaskRead,
    TaskStatus,
)


router = APIRouter(
    prefix="/api/tasks",
    tags=["Tasks"],
)


@router.get("/", response_model=list[TaskRead])
def get_tasks(
    status: TaskStatus | None = Query(default=None),
    room_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    today = date.today()

    arrival_priority = case(
        (
            (
                Task.task_type == "cleaning"
            )
            & (
                Task.status != "completed"
            )
            & (
                Room.next_arrival_date == today
            ),
            0,
        ),
        else_=1,
    )

    statement = (
        select(Task)
        .join(Room, Task.room_id == Room.id)
        .options(
            selectinload(Task.cleaner),
            selectinload(Task.room),
        )
        .order_by(
            arrival_priority,
            Task.created_at.desc(),
        )
    )

    if status is not None:
        statement = statement.where(Task.status == status)

    if room_id is not None:
        statement = statement.where(Task.room_id == room_id)

    return db.scalars(statement).all()


@router.post("/", response_model=TaskRead, status_code=201)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
):
    room = db.get(Room, task_data.room_id)

    if room is None:
        raise HTTPException(
            status_code=404,
            detail="Room not found",
        )

    if room.status != "occupied":
        raise HTTPException(
            status_code=409,
            detail="Guest-request tasks can only be created for occupied rooms.",
        )

    task = Task(
        room_id=room.id,
        task_type=task_data.task_type,
        description=task_data.description,
        status="pending",
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}/assign", response_model=TaskRead)
def assign_task(
    task_id: int,
    assignment: TaskAssignment,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    if task.status == "completed":
        raise HTTPException(
            status_code=409,
            detail="Cannot assign a completed task",
        )

    cleaner = db.get(Cleaner, assignment.cleaner_id)

    if cleaner is None:
        raise HTTPException(
            status_code=404,
            detail="Cleaner not found",
        )

    if not cleaner.is_available:
        raise HTTPException(
            status_code=409,
            detail="Cleaner is currently unavailable",
        )

    task.cleaner_id = cleaner.id

    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}/start", response_model=TaskRead)
def start_task(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    if task.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="Only pending tasks can be started",
        )

    if task.cleaner_id is None:
        raise HTTPException(
            status_code=409,
            detail="Assign a cleaner before starting the task",
        )

    task.status = "in_progress"

    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}/complete", response_model=TaskRead)
def complete_task_endpoint(
    task_id: int,
    db: Session = Depends(get_db),
):
    task = complete_task(db, task_id)

    db.commit()
    db.refresh(task)

    return task
