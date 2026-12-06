
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


WorkflowStatus = Literal[
    "Draft",
    "Active",
    "Paused",
    "Completed"
]


class WorkflowStepCreate(BaseModel):

    title: str = Field(
        min_length=1,
        max_length=200
    )

    description: str | None = None

    order: int = Field(
        ge=1
    )


class WorkflowStepResponse(BaseModel):

    title: str

    description: str | None = None

    order: int

    status: str = "Pending"

    result: str | None = None

    error: str | None = None


class ProjectWorkflowCreate(BaseModel):

    name: str = Field(
        min_length=1,
        max_length=200
    )

    description: str | None = None

    assigned_agent_id: int | None = None

    status: WorkflowStatus = "Draft"

    steps: list[WorkflowStepCreate] = Field(
        default_factory=list
    )


class ProjectWorkflowUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=200
    )

    description: str | None = None

    assigned_agent_id: int | None = None

    status: WorkflowStatus | None = None

    steps: list[WorkflowStepCreate] | None = None


class ProjectWorkflowResponse(BaseModel):

    id: int

    user_id: int

    project_id: int

    assigned_agent_id: int | None

    name: str

    description: str | None

    status: str

    steps: list[WorkflowStepResponse]

    execution_status: str

    execution_result: str | None

    execution_error: str | None

    execution_started_at: datetime | None

    execution_completed_at: datetime | None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
