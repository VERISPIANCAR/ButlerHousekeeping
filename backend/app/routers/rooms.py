
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database.session import get_db
from app.models import Room
from app.schemas.room import RoomRead, RoomDetail, RoomStatus


router = APIRouter(
    prefix="/api/rooms",
    tags=["Rooms"],
)


@router.get("/", response_model=list[RoomRead])
def get_rooms(
    status: RoomStatus | None = Query(default=None),
    db: Session = Depends(get_db),
):
    statement = select(Room).order_by(Room.room_number)

    if status is not None:
        statement = statement.where(Room.status == status)

    rooms = db.scalars(statement).all()

    return rooms


@router.get("/{room_id}", response_model=RoomDetail)
def get_room(
    room_id: int,
    db: Session = Depends(get_db),
):
    statement = (
        select(Room)
        .options(selectinload(Room.tasks))
        .where(Room.id == room_id)
    )

    room = db.scalar(statement)

    if room is None:
        raise HTTPException(
            status_code=404,
            detail="Room not found",
        )

    return room
