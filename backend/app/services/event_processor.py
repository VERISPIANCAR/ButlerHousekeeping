
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.event import Event
from app.models.room import Room
from app.models.room_event_state import RoomEventState
from app.models.task import Task
from app.schemas.event import BookingEventCreate


def _as_utc(value: datetime) -> datetime:
    """Normalize database and incoming timestamps to UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def process_booking_event(
    db: Session,
    payload: BookingEventCreate
) -> tuple[Event, bool]:

    # 1. Check whether this event ID has already been received.
    existing_event = db.query(Event).filter(
        Event.event_id == payload.event_id
    ).first()

    if existing_event is not None:
        return existing_event, True

    # 2. Find the room using its visible room number.
    room = db.query(Room).filter(
        Room.room_number == payload.room_number
    ).first()

    now = datetime.now(timezone.utc)

    # 3. Record the event before deciding whether to apply it.
    event = Event(
        event_id=payload.event_id,
        room_id=room.id if room else None,
        event_type=payload.event_type,
        occurred_at=_as_utc(payload.occurred_at),
        received_at=now,
        processing_status="rejected" if room is None else "accepted",
        processing_message=(
            "Room not found"
            if room is None
            else None
        ),
        raw_payload=payload.model_dump(mode="json")
    )

    db.add(event)
    db.flush()

    # 4. Unknown rooms are recorded but never modify room data.
    if room is None:
        return event, False

    # 5. Check the latest accepted event for this room.
    state = db.query(RoomEventState).filter(
        RoomEventState.room_id == room.id
    ).first()

    if state is not None:
        incoming_time = _as_utc(payload.occurred_at)
        latest_time = _as_utc(state.latest_occurred_at)

        if incoming_time <= latest_time:
            event.processing_status = "stale"
            event.processing_message = (
                "A newer or equally recent event has already been processed"
            )
            return event, False

    # 6. Apply the event to the room.
    if payload.event_type == "checkin":
        room.status = "occupied"
        room.guest_name = payload.guest_name

    elif payload.event_type == "checkout":
        # Only an occupied room transitions to dirty.
        # This prevents duplicate cleaning tasks.
        if room.status == "occupied":
            room.status = "dirty"
            room.guest_name = None

            cleaning_task = Task(
                room_id=room.id,
                task_type="cleaning",
                description=f"Clean and prepare Room {room.room_number}",
                status="pending"
            )

            db.add(cleaning_task)

    # 7. Update the latest accepted event state.
    if state is None:
        state = RoomEventState(
            room_id=room.id,
            latest_event_id=event.event_id,
            latest_occurred_at=_as_utc(payload.occurred_at),
            updated_at=now
        )
        db.add(state)
    else:
        state.latest_event_id = event.event_id
        state.latest_occurred_at = _as_utc(payload.occurred_at)
        state.updated_at = now

    db.flush()

    return event, False
