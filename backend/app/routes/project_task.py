from datetime import datetime, timezone
import json

from app.services.code_generator import generate_project_files
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.project import Project
from app.models.project_task import ProjectTask
from app.models.project_agent import ProjectAgent
from app.models.agent import Agent
from app.models.user import User

from app.schemas.project_task import (
    ProjectTaskCreate,
    ProjectTaskUpdate,
    ProjectTaskResponse
)

from app.services.security import get_current_user
from app.services.ai_engine import generate_ai_response


router = APIRouter(
    prefix="/api/v1/projects",
    tags=["Project Task Management"]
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
# VERIFY TASK OWNERSHIP
# ==========================================

def get_project_task(
    project_id: int,
    task_id: int,
    current_user: User,
    db: Session
):

    task = db.query(ProjectTask).filter(
        ProjectTask.id == task_id,
        ProjectTask.project_id == project_id,
        ProjectTask.user_id == current_user.id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found."
        )

    return task


# ==========================================
# VERIFY AGENT ASSIGNMENT
# ==========================================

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


# ==========================================
# CREATE PROJECT TASK
# ==========================================

@router.post(
    "/{project_id}/tasks",
    response_model=ProjectTaskResponse,
    status_code=201
)
def create_project_task(

    project_id: int,

    task_data: ProjectTaskCreate,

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
        task_data.assigned_agent_id,
        current_user,
        db
    )

    new_task = ProjectTask(

        user_id=current_user.id,

        project_id=project_id,

        title=task_data.title.strip(),

        description=task_data.description,

        assigned_agent_id=task_data.assigned_agent_id,

        status=task_data.status,

        priority=task_data.priority,

        due_date=task_data.due_date

    )

    try:

        db.add(new_task)

        db.commit()

        db.refresh(new_task)

        return new_task

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Task creation failed."
        ) from error


# ==========================================
# GET ALL PROJECT TASKS
# ==========================================

@router.get(
    "/{project_id}/tasks",
    response_model=list[ProjectTaskResponse]
)
def get_project_tasks(

    project_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    return db.query(ProjectTask).filter(
        ProjectTask.project_id == project_id,
        ProjectTask.user_id == current_user.id
    ).order_by(
        ProjectTask.created_at.desc()
    ).all()


# ==========================================
# UPDATE PROJECT TASK
# ==========================================

@router.patch(
    "/{project_id}/tasks/{task_id}",
    response_model=ProjectTaskResponse
)
def update_project_task(

    project_id: int,

    task_id: int,

    task_data: ProjectTaskUpdate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    task = get_project_task(
        project_id,
        task_id,
        current_user,
        db
    )

    update_data = task_data.model_dump(
        exclude_unset=True
    )

    if "title" in update_data:

        if update_data["title"] is None:
            raise HTTPException(
                status_code=422,
                detail="Task title cannot be null."
            )

        update_data["title"] = update_data["title"].strip()

    if "assigned_agent_id" in update_data:

        verify_assigned_agent(
            project_id,
            update_data["assigned_agent_id"],
            current_user,
            db
        )

    try:

        for field, value in update_data.items():

            setattr(task, field, value)

        db.commit()

        db.refresh(task)

        return task

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Task update failed."
        ) from error


# ==========================================
# DELETE PROJECT TASK
# ==========================================

@router.delete(
    "/{project_id}/tasks/{task_id}"
)
def delete_project_task(

    project_id: int,

    task_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    get_user_project(
        project_id,
        current_user,
        db
    )

    task = get_project_task(
        project_id,
        task_id,
        current_user,
        db
    )

    try:

        db.delete(task)

        db.commit()

        return {
            "message": "Task deleted successfully.",
            "project_id": project_id,
            "task_id": task_id
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Task deletion failed."
        ) from error


# ==========================================
# AI TASK EXECUTION ENGINE
# ==========================================

@router.post(
    "/{project_id}/tasks/{task_id}/execute",
    response_model=ProjectTaskResponse
)
async def execute_project_task(

    project_id: int,

    task_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    # STEP 1: Verify project ownership

    get_user_project(
        project_id,
        current_user,
        db
    )

    # STEP 2: Verify task ownership

    task = get_project_task(
        project_id,
        task_id,
        current_user,
        db
    )

    # STEP 3: Check agent assignment

    if task.assigned_agent_id is None:

        raise HTTPException(
            status_code=400,
            detail="No AI agent assigned to this task."
        )

    # STEP 4: Prevent duplicate execution

    if task.execution_status == "Running":

        raise HTTPException(
            status_code=409,
            detail="Task is already running."
        )

    if task.execution_status == "Completed":

        raise HTTPException(
            status_code=409,
            detail="Task is already completed."
        )

    # STEP 5: Fetch assigned agent

    agent = db.query(Agent).filter(
        Agent.id == task.assigned_agent_id,
        Agent.user_id == current_user.id,
        Agent.is_active == True
    ).first()

    if not agent:

        raise HTTPException(
            status_code=404,
            detail="Assigned agent not found or inactive."
        )

    # STEP 6: Verify agent is assigned to project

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

    # STEP 7: Check agent running status

    if agent.status != "Running":

        raise HTTPException(
            status_code=400,
            detail="Agent is stopped. Start the agent before execution."
        )

    # STEP 8: Prepare task prompt

    task_prompt = f"""
You are executing a project task as an AI agent.

AGENT INFORMATION:
Agent Name: {agent.name}
Agent Role: {agent.role}
Agent Type: {agent.agent_type}
Expertise Mode: {agent.expertise_mode}
Response Style: {agent.response_style}

PROJECT TASK:
Title: {task.title}

Description:
{task.description or "No additional description provided."}

Priority: {task.priority}
Due Date: {task.due_date or "Not specified"}

YOUR OBJECTIVE:

1. Understand the task carefully.
2. Break down the work into logical steps.
3. Complete the task using your knowledge and capabilities.
4. Provide a practical and useful result.
5. Explain important decisions where necessary.
6. Clearly mention anything you could not complete.

Return the completed task result in a clear and structured format.
"""

    # STEP 9: Mark execution as Running

    task.execution_status = "Running"

    task.execution_error = None

    task.execution_started_at = datetime.now(timezone.utc)

    task.execution_completed_at = None

    task.result = None

    try:

        db.commit()

        db.refresh(task)

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to start task execution."
        ) from error

    # STEP 10: Execute using Ollama AI Engine

    try:

        ai_result = await generate_ai_response(

            model=agent.model,

            instructions=agent.instructions,

            message=task_prompt,

            temperature=agent.temperature,

            chat_history=None

        )

        # STEP 11: Save successful result

        task.result = ai_result

        task.execution_status = "Completed"

        task.execution_error = None

        task.execution_completed_at = datetime.now(timezone.utc)

        db.commit()

        db.refresh(task)

        return task

    except Exception as error:

        # STEP 12: Save execution failure

        db.rollback()

        task = get_project_task(
            project_id,
            task_id,
            current_user,
            db
        )

        task.execution_status = "Failed"

        task.execution_error = str(error)[:5000]

        task.execution_completed_at = datetime.now(timezone.utc)

        try:

            db.commit()

            db.refresh(task)

        except Exception as db_error:

            db.rollback()

            raise HTTPException(
                status_code=500,
                detail="AI execution failed and failure status could not be saved."
            ) from db_error

        return task

    
# ==========================================
# AUTONOMOUS AI BUILD MODE
# ==========================================

@router.post(
    "/{project_id}/tasks/{task_id}/build",
    response_model=ProjectTaskResponse
)
async def build_project_task(
    project_id: int,
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # STEP 1: Verify project ownership
    project = get_user_project(
        project_id,
        current_user,
        db
    )

    # STEP 2: Verify task ownership
    task = get_project_task(
        project_id,
        task_id,
        current_user,
        db
    )

    # STEP 3: Check assigned agent
    if task.assigned_agent_id is None:
        raise HTTPException(
            status_code=400,
            detail="No AI agent assigned to this task."
        )

    # STEP 4: Prevent duplicate execution
    if task.execution_status == "Running":
        raise HTTPException(
            status_code=409,
            detail="Task is already running."
        )

    if task.execution_status == "Completed":
        raise HTTPException(
            status_code=409,
            detail="Task is already completed."
        )

    # STEP 5: Fetch agent
    agent = db.query(Agent).filter(
        Agent.id == task.assigned_agent_id,
        Agent.user_id == current_user.id,
        Agent.is_active == True
    ).first()

    if not agent:
        raise HTTPException(
            status_code=404,
            detail="Assigned agent not found or inactive."
        )

    # STEP 6: Verify project assignment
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

    # STEP 7: Check running status
    if agent.status != "Running":
        raise HTTPException(
            status_code=400,
            detail="Start the assigned agent before building."
        )

    # STEP 8: Prepare build instructions
    build_prompt = f"""
You are an autonomous software development agent.

AGENT NAME: {agent.name}
AGENT ROLE: {agent.role}
AGENT TYPE: {agent.agent_type}
EXPERTISE: {agent.expertise_mode}

PROJECT NAME: {project.name}

TASK TITLE:
{task.title}

TASK DESCRIPTION:
{task.description or "No additional description provided."}

PRIORITY: {task.priority}

BUILD REQUIREMENTS:

1. Generate a complete working implementation.
2. Generate all necessary source files.
3. Use clean and organized code.
4. Follow the user's requirements carefully.
5. Include useful comments where necessary.
6. Do not generate credentials or secrets.
7. Return the required structured JSON file output.
"""

    # STEP 9: Mark task as Running
    task.execution_status = "Running"
    task.execution_error = None
    task.execution_started_at = datetime.now(timezone.utc)
    task.execution_completed_at = None
    task.result = None

    try:
        db.commit()
        db.refresh(task)

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to start build execution."
        ) from error

    # STEP 10: Generate and save project files
    try:
        build_result = await generate_project_files(
            model=agent.model,
            instructions=agent.instructions or "",
            task=build_prompt,
            project_name=project.name,
            temperature=agent.temperature
        )

        # STEP 11: Save build result
        task.result = json.dumps(
            build_result,
            indent=2
        )

        task.execution_status = "Completed"
        task.execution_error = None
        task.execution_completed_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(task)

        return task

    except Exception as error:
        db.rollback()

        task = get_project_task(
            project_id,
            task_id,
            current_user,
            db
        )

        task.execution_status = "Failed"
        task.execution_error = str(error)[:5000]
        task.execution_completed_at = datetime.now(timezone.utc)

        try:
            db.commit()
            db.refresh(task)

        except Exception as db_error:
            db.rollback()

            raise HTTPException(
                status_code=500,
                detail="Build failed and failure status could not be saved."
            ) from db_error

        return task
