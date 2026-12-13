
from pydantic import BaseModel, Field


class InterpretedTask(BaseModel):
    description: str = Field(
        min_length=3,
        max_length=500,
        description="A clear, actionable housekeeping instruction"
    )


class GuestRequestInterpretation(BaseModel):
    room_number: str | None = Field(
        default=None,
        description="Room number explicitly identified in the message"
    )

    tasks: list[InterpretedTask] = Field(
        default_factory=list,
        description="Actionable tasks requested by the guest"
    )

    notes: list[str] = Field(
        default_factory=list,
        description="Additional instructions that staff should know"
    )

    needs_review: bool = Field(
        description="True if the request is unclear, contradictory, or cannot be safely interpreted"
    )

    review_reason: str | None = Field(
        default=None,
        description="Reason staff review is required, if applicable"
    )
