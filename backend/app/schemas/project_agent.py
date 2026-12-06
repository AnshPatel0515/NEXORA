from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# ==========================================
# ASSIGN AGENTS REQUEST
# ==========================================

class ProjectAgentAssign(BaseModel):

    agent_ids: list[int] = Field(
        min_length=1,
        max_length=50
    )


# ==========================================
# ASSIGNED AGENT RESPONSE
# ==========================================

class ProjectAgentResponse(BaseModel):

    id: int

    project_id: int

    agent_id: int

    assigned_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


# ==========================================
# AVAILABLE AGENT RESPONSE
# ==========================================

class AvailableAgentResponse(BaseModel):

    id: int

    name: str

    role: str

    model: str

    status: str

    icon: str | None = None

    model_config = ConfigDict(
        from_attributes=True
    )