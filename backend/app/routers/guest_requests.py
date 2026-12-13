
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.services.guest_request_processor import process_guest_request

from app.database.session import get_db
from app.models.guest_request import GuestRequest
from app.models.room import Room
from app.schemas.guest_request import (
    GuestRequestCreate,
    GuestRequestRead
)

router = APIRouter(
    prefix="/api/guest-requests",
    tags=["Guest Requests"]
)


@router.post("/", response_model=GuestRequestRead, status_code=201)
def create_guest_request(
    request: GuestRequestCreate,
    db: Session = Depends(get_db)
):
    if request.room_id is not None:
        room = db.query(Room).filter(
            Room.id == request.room_id
        ).first()

        if room is None:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

    guest_request = GuestRequest(
        room_id=request.room_id,
        original_message=request.original_message,
        status="received"
    )

    db.add(guest_request)
    db.commit()
    db.refresh(guest_request)

    return guest_request


@router.get("/", response_model=list[GuestRequestRead])
def get_guest_requests(
    status: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(GuestRequest)

    if status is not None:
        valid_statuses = {
            "received", "processed", "needs_review", "failed"
        }

        if status not in valid_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid guest request status"
            )

        query = query.filter(GuestRequest.status == status)

    return query.order_by(
        GuestRequest.created_at.desc()
    ).all()


@router.get("/review", response_model=list[GuestRequestRead])
def get_requests_for_review(
    db: Session = Depends(get_db)
):
    return db.query(GuestRequest).filter(
        GuestRequest.status == "needs_review"
    ).order_by(
        GuestRequest.created_at.desc()
    ).all()


@router.post("/{request_id}/process", response_model=GuestRequestRead)
def process_guest_request_endpoint(
    request_id: int,
    db: Session = Depends(get_db)
):
    return process_guest_request(db, request_id)
