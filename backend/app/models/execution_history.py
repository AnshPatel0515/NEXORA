
from datetime import datetime

from sqlalchemy import (
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    func
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

class ExecutionHistory(Base):

    __tablename__ = "execution_history"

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

    # Nullable so history can remain if task is deleted
    task_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("project_tasks.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Nullable so history can remain if agent is deleted
    agent_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Snapshot names preserve historical information
    task_title: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )

    agent_name: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )

    # execute or build
    execution_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False
    )

    # Running, Completed, Failed
    status: Mapped[str] = mapped_column(
        String(30),
        default="Running",
        nullable=False,
        index=True
    )

    result: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    error: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )