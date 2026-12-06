
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy.orm import Session

from app.database import get_db

from app.models.project import Project
from app.models.agent import Agent
from app.models.project_agent import ProjectAgent
from app.models.project_workflow import ProjectWorkflow
from app.models.user import User

from app.schemas.project_workflow import (
    ProjectWorkflowCreate,
    ProjectWorkflowUpdate,
    ProjectWorkflowResponse
)

from app.services.security import get_current_user

from app.services.ai_engine import generate_ai_response


router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Project Workflows"]
)


# ==================================================
# VERIFY PROJECT OWNERSHIP
# ==================================================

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


# ==================================================
# VERIFY AGENT ASSIGNMENT
# ==================================================

def verify_assigned_agent(
    project_id: int,
    agent_id: int | None,
    current_user: User,
    db: Session
):

    if agent_id is None:
        return

    agent = db.query(Agent).filter(
        Agent.id == agent_id,
        Agent.user_id == current_user.id,
        Agent.is_active == True
    ).first()

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Agent not found or inactive."
        )

    assignment = db.query(ProjectAgent).filter(
        ProjectAgent.project_id == project_id,
        ProjectAgent.agent_id == agent_id,
        ProjectAgent.user_id == current_user.id
    ).first()

    if not assignment:
        raise HTTPException(
            status_code=400,
            detail="Agent must be assigned to this project first."
        )


# ==================================================
# VERIFY WORKFLOW OWNERSHIP
# ==================================================

def get_project_workflow(
    project_id: int,
    workflow_id: int,
    current_user: User,
    db: Session
):

    workflow = db.query(ProjectWorkflow).filter(
        ProjectWorkflow.id == workflow_id,
        ProjectWorkflow.project_id == project_id,
        ProjectWorkflow.user_id == current_user.id
    ).first()

    if not workflow:
        raise HTTPException(
            status_code=404,
            detail="Workflow not found."
        )

    return workflow


# ==================================================
# CREATE WORKFLOW
# ==================================================

@router.post(
    "/{project_id}/workflows",
    response_model=ProjectWorkflowResponse,
    status_code=201
)
def create_workflow(

    project_id: int,

    workflow_data: ProjectWorkflowCreate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    verify_assigned_agent(
        project_id,
        workflow_data.assigned_agent_id,
        current_user,
        db
    )

    new_workflow = ProjectWorkflow(

        user_id=current_user.id,

        project_id=project_id,

        assigned_agent_id=workflow_data.assigned_agent_id,

        name=workflow_data.name.strip(),

        description=workflow_data.description,

        status=workflow_data.status,

        steps=[
            step.model_dump()
            for step in workflow_data.steps
        ]

    )

    try:

        db.add(new_workflow)

        db.commit()

        db.refresh(new_workflow)

        return new_workflow

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Workflow creation failed."
        ) from error


# ==================================================
# GET ALL PROJECT WORKFLOWS
# ==================================================

@router.get(
    "/{project_id}/workflows",
    response_model=list[ProjectWorkflowResponse]
)
def get_project_workflows(

    project_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    return db.query(ProjectWorkflow).filter(

        ProjectWorkflow.project_id == project_id,

        ProjectWorkflow.user_id == current_user.id

    ).order_by(

        ProjectWorkflow.created_at.desc()

    ).all()


# ==================================================
# GET SINGLE WORKFLOW
# ==================================================

@router.get(
    "/{project_id}/workflows/{workflow_id}",
    response_model=ProjectWorkflowResponse
)
def get_workflow(

    project_id: int,

    workflow_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    return get_project_workflow(
        project_id,
        workflow_id,
        current_user,
        db
    )


# ==================================================
# UPDATE WORKFLOW
# ==================================================

@router.patch(
    "/{project_id}/workflows/{workflow_id}",
    response_model=ProjectWorkflowResponse
)
def update_workflow(

    project_id: int,

    workflow_id: int,

    workflow_data: ProjectWorkflowUpdate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    workflow = get_project_workflow(
        project_id,
        workflow_id,
        current_user,
        db
    )

    if workflow.execution_status == "Running":
        raise HTTPException(
            status_code=409,
            detail="Cannot update a running workflow."
        )

    update_data = workflow_data.model_dump(
        exclude_unset=True
    )

    if "name" in update_data:

        if update_data["name"] is None:
            raise HTTPException(
                status_code=422,
                detail="Workflow name cannot be null."
            )

        update_data["name"] = update_data["name"].strip()

        if not update_data["name"]:
            raise HTTPException(
                status_code=422,
                detail="Workflow name cannot be empty."
            )

    if "assigned_agent_id" in update_data:

        verify_assigned_agent(
            project_id,
            update_data["assigned_agent_id"],
            current_user,
            db
        )

    if "status" in update_data and update_data["status"] is None:

        raise HTTPException(
            status_code=422,
            detail="Workflow status cannot be null."
        )

    if "steps" in update_data:

        if update_data["steps"] is None:
            raise HTTPException(
                status_code=422,
                detail="Workflow steps cannot be null."
            )

        update_data["steps"] = [
            step.model_dump()
            for step in update_data["steps"]
        ]

    try:

        for field, value in update_data.items():

            setattr(workflow, field, value)

        db.commit()

        db.refresh(workflow)

        return workflow

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Workflow update failed."
        ) from error


# ==================================================
# DELETE WORKFLOW
# ==================================================

@router.delete(
    "/{project_id}/workflows/{workflow_id}"
)
def delete_workflow(

    project_id: int,

    workflow_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    workflow = get_project_workflow(
        project_id,
        workflow_id,
        current_user,
        db
    )

    if workflow.execution_status == "Running":
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a running workflow."
        )

    try:

        db.delete(workflow)

        db.commit()

        return {
            "message": "Workflow deleted successfully.",
            "project_id": project_id,
            "workflow_id": workflow_id
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Workflow deletion failed."
        ) from error


# ==================================================
# SEQUENTIAL WORKFLOW EXECUTION ENGINE
# ==================================================

@router.post(
    "/{project_id}/workflows/{workflow_id}/execute",
    response_model=ProjectWorkflowResponse
)
async def execute_workflow(

    project_id: int,

    workflow_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    # STEP 1: Verify project

    get_user_project(
        project_id,
        current_user,
        db
    )

    # STEP 2: Verify workflow

    workflow = get_project_workflow(
        project_id,
        workflow_id,
        current_user,
        db
    )

    # STEP 3: Prevent duplicate execution

    if workflow.execution_status == "Running":

        raise HTTPException(
            status_code=409,
            detail="Workflow is already running."
        )

    # STEP 4: Check workflow status

    if workflow.status != "Active":

        raise HTTPException(
            status_code=400,
            detail="Activate workflow before execution."
        )

    # STEP 5: Check steps

    if not workflow.steps:

        raise HTTPException(
            status_code=400,
            detail="Workflow has no steps."
        )

    # STEP 6: Check assigned agent

    if workflow.assigned_agent_id is None:

        raise HTTPException(
            status_code=400,
            detail="No AI agent assigned to workflow."
        )

    agent = db.query(Agent).filter(

        Agent.id == workflow.assigned_agent_id,

        Agent.user_id == current_user.id,

        Agent.is_active == True

    ).first()

    if not agent:

        raise HTTPException(
            status_code=404,
            detail="Assigned agent not found or inactive."
        )

    # STEP 7: Verify project agent assignment

    assignment = db.query(ProjectAgent).filter(

        ProjectAgent.project_id == project_id,

        ProjectAgent.agent_id == agent.id,

        ProjectAgent.user_id == current_user.id

    ).first()

    if not assignment:

        raise HTTPException(
            status_code=400,
            detail="Agent is not assigned to this project."
        )

    # STEP 8: Check agent status

    if agent.status != "Running":

        raise HTTPException(
            status_code=400,
            detail="Start the assigned agent before execution."
        )

    # STEP 9: Prepare ordered steps

    steps = sorted(
        [dict(step) for step in workflow.steps],
        key=lambda step: step.get("order", 0)
    )

    for step in steps:

        step["status"] = "Pending"

        step["result"] = None

        step["error"] = None

    # STEP 10: Mark workflow running

    workflow.steps = [dict(step) for step in steps]

    workflow.execution_status = "Running"

    workflow.execution_result = None

    workflow.execution_error = None

    workflow.execution_started_at = datetime.now(timezone.utc)

    workflow.execution_completed_at = None

    try:

        db.commit()

        db.refresh(workflow)

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to start workflow."
        ) from error

    # STEP 11: Execute steps one by one

    completed_results = []

    for index, step in enumerate(steps):

        step["status"] = "Running"

        workflow.steps = [dict(item) for item in steps]

        try:

            db.commit()

            previous_results = "\n\n".join(
                completed_results
            ) or "No previous step results."

            step_prompt = f"""
You are an AI agent executing a project workflow step.

WORKFLOW NAME:
{workflow.name}

WORKFLOW DESCRIPTION:
{workflow.description or "No description provided."}

AGENT NAME:
{agent.name}

AGENT ROLE:
{agent.role}

CURRENT STEP:
{step.get("title", "")}

STEP DESCRIPTION:
{step.get("description") or "No description provided."}

PREVIOUS STEP RESULTS:
{previous_results}

INSTRUCTIONS:

1. Complete only the current step.
2. Use previous step results as context.
3. Return a clear and useful result.
4. Do not claim external actions were performed.
5. Explain anything that could not be completed.
6. Do not generate or expose credentials or secrets.

Return the result in a structured format.
"""

            # Execute using existing Ollama AI engine

            ai_result = await generate_ai_response(

                model=agent.model,

                instructions=agent.instructions or "",

                message=step_prompt,

                temperature=agent.temperature,

                chat_history=None

            )

            # Save step result

            step["status"] = "Completed"

            step["result"] = str(ai_result)

            step["error"] = None

            completed_results.append(

                f"Step {step.get('order', index + 1)}: "
                f"{step.get('title', '')}\n"
                f"{ai_result}"

            )

            workflow.steps = [
                dict(item)
                for item in steps
            ]

            db.commit()

        except Exception as error:

            # Save failed step

            step["status"] = "Failed"

            step["error"] = str(error)[:3000]

            workflow.steps = [
                dict(item)
                for item in steps
            ]

            workflow.execution_status = "Failed"

            workflow.execution_error = (
                f"Step {step.get('order', index + 1)} failed: "
                f"{str(error)[:3000]}"
            )

            workflow.execution_result = "\n\n".join(
                completed_results
            )

            workflow.execution_completed_at = datetime.now(
                timezone.utc
            )

            try:

                db.commit()

                db.refresh(workflow)

            except Exception as db_error:

                db.rollback()

                raise HTTPException(
                    status_code=500,
                    detail="Workflow failure could not be saved."
                ) from db_error

            return workflow

    # STEP 12: Mark workflow completed

    workflow.steps = [
        dict(item)
        for item in steps
    ]

    workflow.execution_status = "Completed"

    workflow.execution_result = "\n\n".join(
        completed_results
    )

    workflow.execution_error = None

    workflow.execution_completed_at = datetime.now(
        timezone.utc
    )

    try:

        db.commit()

        db.refresh(workflow)

        return workflow

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save workflow completion."
        ) from error
