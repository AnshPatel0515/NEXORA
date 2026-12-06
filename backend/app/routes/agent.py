from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.agent import Agent
from app.models.user import User

from app.schemas.agent import (
    AgentCreate,
    AgentUpdate,
    AgentResponse
)

from app.services.security import get_current_user


router = APIRouter(
    prefix="/api/v1/agents",
    tags=["AI Agents"]
)


# ==========================================
# HELPER: GET USER'S ACTIVE AGENT
# ==========================================

def get_user_agent(
    agent_id: int,
    current_user: User,
    db: Session
):
    agent = db.query(Agent).filter(
        Agent.id == agent_id,
        Agent.user_id == current_user.id,
        Agent.is_active.is_(True)
    ).first()

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Agent not found or inactive."
        )

    return agent


# ==========================================
# CREATE NEW AGENT
# ==========================================

@router.post(
    "/",
    response_model=AgentResponse,
    status_code=201
)
def create_agent(
    agent_data: AgentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:

        new_agent = Agent(
            user_id=current_user.id,

            name=agent_data.name,
            role=agent_data.role,
            model=agent_data.model,
            agent_type=agent_data.agent_type,
            instructions=agent_data.instructions,

            # INTELLIGENCE MODE
            expertise_mode=agent_data.expertise_mode,

            # ADVANCED CONFIGURATION
            temperature=agent_data.temperature,
            tools=agent_data.tools,
            response_style=agent_data.response_style,

            # INITIAL LIFECYCLE STATE
            status="Stopped",
            tasks=0,
            is_active=True,
            icon="🤖"
        )

        db.add(new_agent)
        db.commit()
        db.refresh(new_agent)

        return new_agent

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Agent creation failed."
        ) from error


# ==========================================
# GET ALL ACTIVE AGENTS
# ==========================================

@router.get(
    "/",
    response_model=list[AgentResponse]
)
def get_all_agents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    agents = db.query(Agent).filter(
        Agent.user_id == current_user.id,
        Agent.is_active.is_(True)
    ).order_by(
        Agent.id.desc()
    ).all()

    return agents


# ==========================================
# GET SINGLE AGENT
# ==========================================

@router.get(
    "/{agent_id}",
    response_model=AgentResponse
)
def get_agent(
    agent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return get_user_agent(
        agent_id,
        current_user,
        db
    )


# ==========================================
# UPDATE AGENT CONFIGURATION
# ==========================================

@router.put(
    "/{agent_id}",
    response_model=AgentResponse
)
def update_agent(
    agent_id: int,
    agent_data: AgentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    agent = get_user_agent(
        agent_id,
        current_user,
        db
    )

    try:

        # BASIC CONFIGURATION

        agent.name = agent_data.name
        agent.role = agent_data.role
        agent.model = agent_data.model
        agent.agent_type = agent_data.agent_type
        agent.instructions = agent_data.instructions

        # INTELLIGENCE MODE

        agent.expertise_mode = agent_data.expertise_mode

        # ADVANCED CONFIGURATION

        agent.temperature = agent_data.temperature
        agent.tools = agent_data.tools
        agent.response_style = agent_data.response_style

        db.commit()
        db.refresh(agent)

        return agent

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Agent update failed."
        ) from error


# ==========================================
# START AGENT
# ==========================================

@router.patch(
    "/{agent_id}/status",
    response_model=AgentResponse
)
def update_agent_status(
    agent_id: int,
    status: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # VALIDATE REQUESTED STATUS

    allowed_statuses = ["Running", "Stopped"]

    if status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid status. Allowed values: Running, Stopped."
        )

    agent = get_user_agent(
        agent_id,
        current_user,
        db
    )

    try:

        # IDEMPOTENT STATUS UPDATE

        if agent.status == status:
            return agent

        # UPDATE LIFECYCLE STATUS

        if status == "Running":

            agent.status = "Running"

        elif status == "Stopped":

            agent.status = "Stopped"

        db.commit()
        db.refresh(agent)

        return agent

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Agent status update failed."
        ) from error


# ==========================================
# DELETE AGENT (SOFT DELETE)
# ==========================================

@router.delete("/{agent_id}")
def delete_agent(
    agent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    agent = get_user_agent(
        agent_id,
        current_user,
        db
    )

    try:

        # STOP AGENT BEFORE DELETION

        agent.status = "Stopped"

        # SOFT DELETE

        agent.is_active = False

        db.commit()

        return {
            "message": "Agent deleted successfully.",
            "agent_id": agent_id,
            "status": "Stopped"
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Agent deletion failed."
        ) from error