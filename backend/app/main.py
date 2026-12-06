from app.models.project_workflow import ProjectWorkflow
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.models.memory import AgentMemory
from app.database import Base, engine

# ==========================================
# DATABASE MODELS
# ==========================================

from app.models.user import User
from app.models.project import Project
from app.models.agent import Agent
from app.models.chat_message import ChatMessage
from app.models.project_agent import ProjectAgent
from app.models.project_task import ProjectTask
from app.models.execution_history import ExecutionHistory

from app.routes.project_workflow import router as project_workflow_router
# ==========================================
# API ROUTES
# ==========================================

from app.routes.project import router as project_router
from app.routes.project_agent import router as project_agent_router
from app.routes.project_task import router as project_task_router
from app.routes.auth import router as auth_router
from app.routes.dashboard import router as dashboard_router
from app.routes.agent import router as agent_router
from app.routes.chat import router as chat_router


# ==========================================
# CREATE DATABASE TABLES
# ==========================================

Base.metadata.create_all(bind=engine)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="NEXORA API",
    description="AI Agent Infrastructure Platform",
    version="2.2.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# REGISTER API ROUTES
# ==========================================

app.include_router(project_router)
app.include_router(project_agent_router)
app.include_router(project_task_router)
app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(agent_router)
app.include_router(chat_router)
app.include_router(project_workflow_router)


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to NEXORA Backend!",
        "status": "Running",
        "platform": "NEXORA",
        "version": "2.2.0"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "NEXORA API",
        "database": "Connected"
    }
