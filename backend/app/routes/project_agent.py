from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.project import Project
from app.models.agent import Agent
from app.models.user import User
from app.models.project_agent import ProjectAgent

from app.schemas.project_agent import (
    ProjectAgentAssign,
    ProjectAgentResponse,
    AvailableAgentResponse
)

from app.services.security import get_current_user


router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Project Agent Assignment"]
)


# ==========================================
# VERIFY PROJECT OWNERSHIP
# ==========================================

def get_user_project(
    project_id: int,
    current_user: User,
    db: Session
):

    project = db.query(Project).filter(
        Project.id == project_id,
        Project.user_id == current_user.id
    ).first()

    if not project:

        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    return project


# ==========================================
# GET AVAILABLE USER AGENTS
# ==========================================

@router.get(
    "/{project_id}/available-agents",
    response_model=list[AvailableAgentResponse]
)
def get_available_agents(

    project_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    return db.query(Agent).filter(
        Agent.user_id == current_user.id,
        Agent.is_active == True
    ).order_by(
        Agent.id.desc()
    ).all()


# ==========================================
# GET PROJECT ASSIGNED AGENTS
# ==========================================

@router.get(
    "/{project_id}/agents",
    response_model=list[ProjectAgentResponse]
)
def get_project_agents(

    project_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    return db.query(ProjectAgent).filter(
        ProjectAgent.project_id == project_id,
        ProjectAgent.user_id == current_user.id
    ).order_by(
        ProjectAgent.id.asc()
    ).all()


# ==========================================
# ASSIGN MULTIPLE AGENTS TO PROJECT
# ==========================================

@router.post(
    "/{project_id}/agents",
    response_model=list[ProjectAgentResponse],
    status_code=201
)
def assign_project_agents(

    project_id: int,

    assignment_data: ProjectAgentAssign,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    agent_ids = assignment_data.agent_ids

    # Remove duplicate IDs from request.

    agent_ids = list(dict.fromkeys(agent_ids))

    # VERIFY ALL AGENTS BELONG TO CURRENT USER.

    agents = db.query(Agent).filter(
        Agent.id.in_(agent_ids),
        Agent.user_id == current_user.id,
        Agent.is_active == True
    ).all()

    if len(agents) != len(agent_ids):

        raise HTTPException(
            status_code=404,
            detail="One or more agents were not found or are inactive."
        )

    # GET ALREADY ASSIGNED AGENTS.

    existing_assignments = db.query(ProjectAgent).filter(
        ProjectAgent.project_id == project_id,
        ProjectAgent.user_id == current_user.id,
        ProjectAgent.agent_id.in_(agent_ids)
    ).all()

    existing_agent_ids = {
        item.agent_id
        for item in existing_assignments
    }

    # PREVENT DUPLICATE ASSIGNMENTS.

    new_assignments = []

    for agent_id in agent_ids:

        if agent_id in existing_agent_ids:
            continue

        assignment = ProjectAgent(

            user_id=current_user.id,

            project_id=project_id,

            agent_id=agent_id

        )

        db.add(assignment)

        new_assignments.append(assignment)

    try:

        db.commit()

        for assignment in new_assignments:
            db.refresh(assignment)

        return db.query(ProjectAgent).filter(
            ProjectAgent.project_id == project_id,
            ProjectAgent.user_id == current_user.id
        ).order_by(
            ProjectAgent.id.asc()
        ).all()

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Agent assignment failed."
        ) from error


# ==========================================
# REMOVE AGENT FROM PROJECT
# ==========================================

@router.delete(
    "/{project_id}/agents/{agent_id}"
)
def remove_project_agent(

    project_id: int,

    agent_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    assignment = db.query(ProjectAgent).filter(
        ProjectAgent.project_id == project_id,
        ProjectAgent.agent_id == agent_id,
        ProjectAgent.user_id == current_user.id
    ).first()

    if not assignment:

        raise HTTPException(
            status_code=404,
            detail="Agent assignment not found."
        )

    try:

        db.delete(assignment)

        db.commit()

        return {
            "message": "Agent removed from project successfully.",
            "project_id": project_id,
            "agent_id": agent_id
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to remove agent from project."
        ) from error