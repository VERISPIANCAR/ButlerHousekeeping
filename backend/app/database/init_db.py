
from app.database.connection import Base, engine
from app.models import (
    Room,
    Cleaner,
    Task,
    GuestRequest,
    Event,
    RoomEventState,
)


def initialize_database() -> None:
    Base.metadata.create_all(bind=engine)
