from datetime import date

from pydantic import BaseModel, ConfigDict, Field


# Create Project Schema
class ProjectCreate(BaseModel):

    name: str = Field(min_length=1, max_length=150)

    description: str | None = None

    category: str

    status: str = "Planning"

    progress: int = Field(default=0, ge=0, le=100)

    deadline: date | None = None


# Project Response Schema
class ProjectResponse(BaseModel):

    id: int

    name: str

    description: str | None

    category: str

    status: str

    progress: int

    deadline: date | None

    model_config = ConfigDict(from_attributes=True)