from datetime import date

from sqlalchemy import (
    String,
    Text,
    Integer,
    Date,
    ForeignKey
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Project(Base):

    __tablename__ = "projects"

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

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="Planning"
    )

    progress: Mapped[int] = mapped_column(
        Integer,
        default=0
    )

    deadline: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )