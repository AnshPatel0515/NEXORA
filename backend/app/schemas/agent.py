from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


ExpertiseMode = Literal["Specialized", "Flexible"]


class AgentCreate(BaseModel):

    name: str = Field(min_length=2, max_length=150)

    role: str = Field(min_length=2, max_length=150)

    model: str = "qwen2.5:3b"

    agent_type: str = "General Assistant"

    instructions: str = Field(min_length=1)

    expertise_mode: ExpertiseMode = "Specialized"

    temperature: float = Field(default=0.7, ge=0.0, le=2.0)

    tools: list[str] = Field(default_factory=list)

    response_style: str = "Professional"


class AgentUpdate(BaseModel):

    name: str = Field(min_length=2, max_length=150)

    role: str = Field(min_length=2, max_length=150)

    model: str

    agent_type: str

    instructions: str

    expertise_mode: ExpertiseMode = "Specialized"

    temperature: float = Field(ge=0.0, le=2.0)

    tools: list[str] = Field(default_factory=list)

    response_style: str


class AgentResponse(BaseModel):

    id: int

    user_id: int

    name: str

    role: str

    model: str

    agent_type: str

    instructions: str

    expertise_mode: ExpertiseMode

    temperature: float

    tools: list[str]

    response_style: str

    status: str

    is_active: bool

    tasks: int

    icon: str

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)