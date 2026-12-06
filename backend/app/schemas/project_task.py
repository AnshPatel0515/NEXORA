from datetime import datetime, date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


TaskStatus = Literal[
    "Todo",
    "In Progress",
    "Review",
    "Completed"
]

TaskPriority = Literal[
    "Low",
    "Medium",
    "High",
    "Critical"
]

ExecutionStatus = Literal[
    "Pending",
    "Running",
    "Completed",
    "Failed"
]


class ProjectTaskCreate(BaseModel):

    title: str = Field(
        min_length=1,
        max_length=200
    )

    description: str | None = None

    assigned_agent_id: int | None = None

    status: TaskStatus = "Todo"

    priority: TaskPriority = "Medium"

    due_date: date | None = None


class ProjectTaskUpdate(BaseModel):

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=200
    )

    description: str | None = None

    assigned_agent_id: int | None = None

    status: TaskStatus | None = None

    priority: TaskPriority | None = None

    due_date: date | None = None


class ProjectTaskResponse(BaseModel):

    id: int

    user_id: int

    project_id: int

    assigned_agent_id: int | None

    title: str

    description: str | None

    status: str

    priority: str

    due_date: date | None

    # EXECUTION DETAILS
    execution_status: ExecutionStatus

    result: str | None

    execution_error: str | None

    execution_started_at: datetime | None

    execution_completed_at: datetime | None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )