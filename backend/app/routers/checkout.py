from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.services.housekeeping import checkout_room
from app.schemas.checkout import CheckoutResponse


router = APIRouter(
    prefix="/api/rooms",
    tags=["Checkout"],
)


@router.patch("/{room_id}/checkout", response_model=CheckoutResponse)
def checkout_guest(
    room_id: int,
    db: Session = Depends(get_db),
):
    try:
        room, cleaning_task = checkout_room(db, room_id)

        db.commit()

        db.refresh(room)
        db.refresh(cleaning_task)

        return CheckoutResponse(
            message=f"Room {room.room_number} checked out successfully.",
            room=room,
            cleaning_task=cleaning_task,
        )

    except Exception:
        db.rollback()
        raise