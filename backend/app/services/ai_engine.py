from typing import Optional

import httpx


OLLAMA_URL = "http://localhost:11434/api/chat"

DEFAULT_TEMPERATURE = 0.7
REQUEST_TIMEOUT = 180.0

ALLOWED_HISTORY_ROLES = {"user", "assistant"}


async def generate_ai_response(
    model: str,
    instructions: str,
    message: str,
    temperature: float = DEFAULT_TEMPERATURE,
    chat_history: Optional[list[dict[str, str]]] = None
) -> str:

    # Validate required inputs
    if not model or not model.strip():
        raise ValueError("AI model name is required.")

    if not message or not message.strip():
        raise ValueError("User message cannot be empty.")

    # Validate temperature
    try:
        temperature = float(temperature)
    except (TypeError, ValueError):
        temperature = DEFAULT_TEMPERATURE

    temperature = max(0.0, min(temperature, 2.0))

    # Prepare chat history
    if chat_history is None:
        chat_history = []

    # System instructions
    messages = [
        {
            "role": "system",
            "content": instructions or "You are a helpful AI assistant."
        }
    ]

    # Previous conversation
    for item in chat_history:

        role = item.get("role")
        content = item.get("content")

        if role not in ALLOWED_HISTORY_ROLES:
            continue

        if not content:
            continue

        messages.append({
            "role": role,
            "content": content
        })

    # Current user message
    messages.append({
        "role": "user",
        "content": message
    })

    # Ollama API payload
    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": temperature
        }
    }

    # Connect to Ollama
    try:

        async with httpx.AsyncClient(
            timeout=REQUEST_TIMEOUT
        ) as client:

            response = await client.post(
                OLLAMA_URL,
                json=payload
            )

            response.raise_for_status()

            data = response.json()

            ai_message = data.get("message", {})

            content = ai_message.get("content")

            if not content or not content.strip():
                raise RuntimeError(
                    "Ollama returned an empty response."
                )

            return content.strip()

    except httpx.TimeoutException as error:

        raise RuntimeError(
            "AI model response timed out. Please try again."
        ) from error

    except httpx.HTTPStatusError as error:

        raise RuntimeError(
            f"Ollama API error: {error.response.text}"
        ) from error

    except httpx.RequestError as error:

        raise RuntimeError(
            "Unable to connect to Ollama. "
            "Make sure Ollama is running."
        ) from error