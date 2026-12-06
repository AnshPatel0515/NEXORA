
from datetime import datetime

from sqlalchemy import (
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    JSON,
    func
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ProjectWorkflow(Base):

    __tablename__ = "project_workflows"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    project_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    assigned_agent_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    # Workflow status
    status: Mapped[str] = mapped_column(
        String(30),
        default="Draft",
        nullable=False
    )

    # Workflow steps and individual results
    steps: Mapped[list] = mapped_column(
        JSON,
        default=list,
        nullable=False
    )

    # Execution tracking
    execution_status: Mapped[str] = mapped_column(
        String(30),
        default="Pending",
        nullable=False
    )

    execution_result: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    execution_error: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    execution_started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    execution_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
