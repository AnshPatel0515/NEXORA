from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# SEND MESSAGE REQUEST
class ChatMessageCreate(BaseModel):

    content: str = Field(
        min_length=1,
        max_length=10000
    )


# CHAT MESSAGE RESPONSE
class ChatMessageResponse(BaseModel):

    id: int

    user_id: int

    agent_id: int

    role: str

    content: str

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)