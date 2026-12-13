
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import Cleaner
from app.schemas.cleaner import CleanerRead


router = APIRouter(
    prefix="/api/cleaners",
    tags=["Cleaners"],
)


@router.get("/", response_model=list[CleanerRead])
def get_cleaners(
    available: bool | None = Query(default=None),
    db: Session = Depends(get_db),
):
    statement = select(Cleaner).order_by(Cleaner.name)

    if available is not None:
        statement = statement.where(
            Cleaner.is_available == available
        )

    cleaners = db.scalars(statement).all()

    return cleaners
