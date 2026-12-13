
from pydantic import BaseModel, ConfigDict


class CleanerRead(BaseModel):
    id: int
    name: str
    is_available: bool

    model_config = ConfigDict(from_attributes=True)
