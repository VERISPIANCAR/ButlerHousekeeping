from pydantic import BaseModel

from app.schemas.room import RoomRead
from app.schemas.task import TaskRead


class CheckoutResponse(BaseModel):
    message: str
    room: RoomRead
    cleaning_task: TaskRead