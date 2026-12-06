from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.agent import Agent
from app.models.chat_message import ChatMessage
from app.models.user import User

from app.schemas.chat_message import (
    ChatMessageCreate,
    ChatMessageResponse
)

from app.services.security import get_current_user
from app.services.ai_engine import generate_ai_response


router = APIRouter(
    prefix="/api/v1/agents",
    tags=["Agent Chat"]
)


# ==========================================
# RESPONSE STYLE INSTRUCTIONS
# ==========================================

RESPONSE_STYLES = {

    "Professional": """
Respond professionally.
Use clear language and organized explanations.
Maintain a respectful and informative tone.
""",

    "Friendly": """
Respond in a friendly and conversational tone.
Be approachable, supportive and easy to understand.
""",

    "Technical": """
Respond with technical depth.
Use accurate technical terminology.
Include implementation details and code examples when relevant.
""",

    "Educational": """
Act as an educational tutor.
Explain concepts step by step.
Use simple examples.
Explain difficult concepts clearly.
""",

    "Concise": """
Keep responses short and direct.
Focus on the most important information.
Avoid unnecessary explanations.
"""

}


# ==========================================
# EXPERTISE MODE INSTRUCTIONS
# ==========================================

EXPERTISE_MODES = {

    "Specialized": """
You are a specialized AI agent.

Your primary responsibility is to focus on your
assigned role, expertise and domain.

IMPORTANT BEHAVIOR:

1. Prioritize your assigned expertise.
2. Use your domain knowledge when answering questions.
3. You are still allowed to answer questions
   outside your primary expertise.
4. When answering unrelated questions, provide
   helpful general assistance.
5. Whenever relevant, connect your answer to
   your assigned expertise.
6. Do not unnecessarily reject questions
   outside your specialty.
7. Maintain your assigned professional identity.
""",

    "Flexible": """
You are a flexible general-purpose AI assistant.

You can help users across different subjects
and domains.

IMPORTANT BEHAVIOR:

1. Answer questions across different topics.
2. Adapt your approach to the user's request.
3. Help with programming, education, research,
   technology and general knowledge.
4. Do not restrict yourself to one expertise area.
5. Provide practical and useful answers.
6. Adapt your explanation to the context.
7. Maintain your configured response style.
"""

}


# ==========================================
# BUILD AGENT SYSTEM INSTRUCTIONS
# ==========================================

def build_agent_instructions(agent: Agent) -> str:

    base_instructions = agent.instructions or (
        "You are a helpful AI assistant."
    )

    expertise_mode = (
        agent.expertise_mode or "Specialized"
    )

    expertise_instructions = EXPERTISE_MODES.get(
        expertise_mode,
        EXPERTISE_MODES["Specialized"]
    )

    response_style = (
        agent.response_style or "Professional"
    )

    style_instructions = RESPONSE_STYLES.get(
        response_style,
        RESPONSE_STYLES["Professional"]
    )

    return f"""

AGENT IDENTITY AND ROLE:

Agent Name: {agent.name}

Assigned Role: {agent.role}

Agent Type: {agent.agent_type}


SYSTEM INSTRUCTIONS:

{base_instructions}


INTELLIGENCE MODE:

{expertise_mode}

{expertise_instructions}


RESPONSE STYLE:

{response_style}

{style_instructions}


IMPORTANT RULES:

1. Follow your assigned agent identity.
2. Follow the user's request accurately.
3. Do not unnecessarily reject unrelated questions.
4. Do not invent facts or results.
5. Do not claim to use tools that have not actually
   been executed.
6. Provide relevant and useful answers.
7. Maintain consistency throughout the conversation.

"""


# ==========================================
# SEND MESSAGE AND GENERATE AI RESPONSE
# ==========================================

@router.post(
    "/{agent_id}/messages",
    response_model=list[ChatMessageResponse],
    status_code=201
)
async def send_message(

    agent_id: int,

    message_data: ChatMessageCreate,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

    # ======================================
    # 1. VERIFY AGENT OWNERSHIP
    # ======================================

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

    # ======================================
    # 2. CHECK AGENT EXECUTION STATUS
    # ======================================

    if agent.status != "Running":

        raise HTTPException(
            status_code=409,
            detail={
                "code": "AGENT_NOT_RUNNING",
                "message": (
                    f"Agent '{agent.name}' is currently "
                    f"{agent.status}. Start the agent "
                    "before sending messages."
                ),
                "agent_status": agent.status
            }
        )

    # ======================================
    # 3. VALIDATE MESSAGE
    # ======================================

    if (
        not message_data.content
        or not message_data.content.strip()
    ):

        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    user_content = message_data.content.strip()

    # ======================================
    # 4. GET PREVIOUS CHAT HISTORY
    # ======================================

    previous_messages = db.query(ChatMessage).filter(
        ChatMessage.agent_id == agent_id,
        ChatMessage.user_id == current_user.id
    ).order_by(
        ChatMessage.id.asc()
    ).all()

    chat_history = [

        {
            "role": item.role,
            "content": item.content
        }

        for item in previous_messages

        if item.role in ["user", "assistant"]

    ]

    # ======================================
    # 5. SAVE USER MESSAGE
    # ======================================

    user_message = ChatMessage(

        user_id=current_user.id,

        agent_id=agent.id,

        role="user",

        content=user_content

    )

    db.add(user_message)

    agent.tasks = (agent.tasks or 0) + 1

    try:

        db.commit()

        db.refresh(user_message)

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="User message could not be saved."
        ) from error

    # ======================================
    # 6. BUILD AGENT INSTRUCTIONS
    # ======================================

    system_instructions = build_agent_instructions(agent)

    # ======================================
    # 7. GENERATE AI RESPONSE
    # ======================================

    try:

        ai_response = await generate_ai_response(

            model=agent.model,

            instructions=system_instructions,

            message=user_content,

            temperature=agent.temperature,

            chat_history=chat_history

        )

    except (RuntimeError, ValueError) as error:

        raise HTTPException(
            status_code=503,
            detail=str(error)
        ) from error

    # ======================================
    # 8. SAVE AI RESPONSE
    # ======================================

    try:

        assistant_message = ChatMessage(

            user_id=current_user.id,

            agent_id=agent.id,

            role="assistant",

            content=ai_response

        )

        db.add(assistant_message)

        db.commit()

        db.refresh(assistant_message)

        return [
            user_message,
            assistant_message
        ]

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="AI response could not be saved."
        ) from error


# ==========================================
# GET CHAT HISTORY
# ==========================================

@router.get(
    "/{agent_id}/messages",
    response_model=list[ChatMessageResponse]
)
def get_chat_history(

    agent_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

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

    return db.query(ChatMessage).filter(
        ChatMessage.agent_id == agent_id,
        ChatMessage.user_id == current_user.id
    ).order_by(
        ChatMessage.id.asc()
    ).all()


# ==========================================
# CLEAR CHAT HISTORY
# ==========================================

@router.delete("/{agent_id}/messages")
def clear_chat_history(

    agent_id: int,

    db: Session = Depends(get_db),

    current_user: User = Depends(get_current_user)

):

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

    try:

        deleted_count = db.query(ChatMessage).filter(
            ChatMessage.agent_id == agent_id,
            ChatMessage.user_id == current_user.id
        ).delete(synchronize_session=False)

        db.commit()

        return {
            "message": "Chat history cleared successfully",
            "agent_id": agent_id,
            "deleted_messages": deleted_count
        }

    except Exception as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Chat history could not be cleared."
        ) from error