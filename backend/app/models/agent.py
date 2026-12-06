from datetime import datetime

from sqlalchemy import (
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    Float,
    JSON,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Agent(Base):

    __tablename__ = "agents"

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

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    model: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="qwen2.5:3b"
    )

    agent_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="General Assistant"
    )

    instructions: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    # AGENT INTELLIGENCE MODE
    expertise_mode: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="Specialized"
    )

    temperature: Mapped[float] = mapped_column(
        Float,
        nullable=False,
        default=0.7
    )

    tools: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
        default=list
    )

    response_style: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="Professional"
    )

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="Stopped"
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    tasks: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    icon: Mapped[str] = mapped_column(
        String(50),
        default="🤖"
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )