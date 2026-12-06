from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.project import Project
from app.models.user import User
from app.services.security import get_current_user


router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Dashboard"]
)


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Total Projects
    total_projects = db.query(Project).filter(
        Project.user_id == current_user.id
    ).count()

    # Active Projects
    active_projects = db.query(Project).filter(
        Project.user_id == current_user.id,
        Project.status == "In Progress"
    ).count()

    # Completed Projects
    completed_projects = db.query(Project).filter(
        Project.user_id == current_user.id,
        Project.status == "Completed"
    ).count()

    # Planning Projects
    planning_projects = db.query(Project).filter(
        Project.user_id == current_user.id,
        Project.status == "Planning"
    ).count()

    # Average Project Progress
    average_progress = db.query(
        func.avg(Project.progress)
    ).filter(
        Project.user_id == current_user.id
    ).scalar()

    average_progress = round(
        float(average_progress or 0), 2
    )

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "planning_projects": planning_projects,
        "average_progress": average_progress,
        "user": current_user.full_name
    }