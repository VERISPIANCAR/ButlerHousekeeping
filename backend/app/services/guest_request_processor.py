
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.guest_request import GuestRequest
from app.models.room import Room
from app.models.task import Task
from app.services.ai_processor import interpret_guest_request


def process_guest_request(
    db: Session,
    request_id: int
) -> GuestRequest:

    guest_request = db.query(GuestRequest).filter(
        GuestRequest.id == request_id
    ).first()

    if guest_request is None:
        raise HTTPException(
            status_code=404,
            detail="Guest request not found"
        )

    if guest_request.status in ("processed", "needs_review"):
        raise HTTPException(
            status_code=409,
            detail="Guest request has already been processed"
        )

    try:
        interpretation = interpret_guest_request(
            guest_request.original_message
        )
        guest_request.review_reason = None
        
        room = None

        # Resolve the room number explicitly identified by Gemini.
        if interpretation.room_number:
            room = db.query(Room).filter(
                Room.room_number == interpretation.room_number
            ).first()

            # If a room was supplied during submission,
            # both room references must agree.
            if (
                guest_request.room_id is not None
                and (
                    room is None
                    or room.id != guest_request.room_id
                )
            ):
                interpretation.needs_review = True
                interpretation.review_reason = (
                    "The room identified in the message does not "
                    "match the room supplied with the request."
                )

        # If Gemini did not identify a room, use the supplied room.
        elif guest_request.room_id is not None:
            room = db.query(Room).filter(
                Room.id == guest_request.room_id
            ).first()

        # Do not create tasks for ambiguous or unverified requests.
        if interpretation.needs_review or room is None:
            guest_request.status = "needs_review"
            guest_request.review_reason = (
                interpretation.review_reason
                or "The request could not be associated with a valid room."
            )

        else:
            for interpreted_task in interpretation.tasks:
                task = Task(
                    room_id=room.id,
                    guest_request_id=guest_request.id,
                    task_type="guest_request",
                    description=interpreted_task.description,
                    status="pending"
                )
                db.add(task)

            guest_request.room_id = room.id
            guest_request.status = "processed"

        guest_request.interpretation = interpretation.model_dump()
        guest_request.processed_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(guest_request)

        return guest_request

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        guest_request = db.query(GuestRequest).filter(
            GuestRequest.id == request_id
        ).first()

        if guest_request is not None:
            guest_request.status = "failed"
            guest_request.review_reason = (
                "AI processing failed. The original message has been retained."
            )
            db.commit()

        raise HTTPException(
            status_code=502,
            detail="Guest request processing failed. The original message was retained."
        )
