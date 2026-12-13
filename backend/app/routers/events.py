
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.models.event import Event

from app.database.session import get_db
from app.schemas.event import (
    BookingEventCreate,
    BookingEventResponse
)
from app.services.event_processor import process_booking_event


router = APIRouter(
    prefix="/api/events",
    tags=["Booking Events"]
)


@router.post("/", response_model=BookingEventResponse)
def receive_booking_event(
    payload: BookingEventCreate,
    db: Session = Depends(get_db)
):
    try:
        event, duplicate = process_booking_event(db, payload)

        db.commit()
        db.refresh(event)

        return BookingEventResponse(
            message=(
                "Duplicate event ignored"
                if duplicate
                else event.processing_message or "Event received successfully"
            ),
            duplicate=duplicate,
            event=event
        )

    except IntegrityError:
        db.rollback()

        # A simultaneous request may have inserted the same event ID.
        existing_event = db.query(Event).filter(
    Event.event_id == payload.event_id
).first()

        if existing_event is not None:
            return BookingEventResponse(
                message="Duplicate event ignored",
                duplicate=True,
                event=existing_event
            )

        raise HTTPException(
            status_code=409,
            detail="Booking event conflicts with existing data"
        )

    except Exception:
        db.rollback()
        raise
