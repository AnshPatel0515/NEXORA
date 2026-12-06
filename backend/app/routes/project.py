from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectResponse

from app.services.security import get_current_user


router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Projects"]
)


# CREATE PROJECT
@router.post("/", response_model=ProjectResponse, status_code=201)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        new_project = Project(
            user_id=current_user.id,
            name=project_data.name,
            description=project_data.description,
            category=project_data.category,
            status=project_data.status,
            progress=project_data.progress,
            deadline=project_data.deadline
        )

        db.add(new_project)
        db.commit()
        db.refresh(new_project)

        return new_project

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Project creation failed."
        ) from error


# GET ALL USER PROJECTS
@router.get("/", response_model=list[ProjectResponse])
def get_all_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return db.query(Project).filter(
        Project.user_id == current_user.id
    ).order_by(
        Project.id.desc()
    ).all()


# UPDATE USER PROJECT
@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    try:
        project.name = project_data.name
        project.description = project_data.description
        project.category = project_data.category
        project.status = project_data.status
        project.progress = project_data.progress
        project.deadline = project_data.deadline

        db.commit()
        db.refresh(project)

        return project

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Project update failed."
        ) from error


# DELETE USER PROJECT
@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == current_user.id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    try:
        db.delete(project)
        db.commit()

        return {
            "message": "Project deleted successfully",
            "project_id": project_id
        }

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Project deletion failed"
        ) from error