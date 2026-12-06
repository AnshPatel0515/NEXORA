
import json
import re

from typing import Any

from app.services.ai_engine import generate_ai_response
from app.services.file_tools import get_safe_path, write_file


MAX_FILES = 10
MAX_FILE_SIZE = 50_000
MAX_TOTAL_SIZE = 200_000

ALLOWED_EXTENSIONS = {
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".css",
    ".html",
    ".json",
    ".md",
    ".txt",
    ".svg",
    ".yml",
    ".yaml",
}

BLOCKED_NAMES = {
    ".env",
    ".git",
    "node_modules",
    "venv",
    ".venv",
    "__pycache__",
}


def clean_project_name(name: str) -> str:
    """Convert project name into a safe folder name."""

    if not isinstance(name, str) or not name.strip():
        raise ValueError("Project name cannot be empty.")

    slug = re.sub(r"[^a-zA-Z0-9_-]", "-", name.strip())
    slug = slug.strip("-_").lower()

    if not slug:
        raise ValueError("Invalid project name.")

    return slug[:60]


def extract_json(response: str) -> dict:
    """Extract JSON from AI response, including markdown-wrapped JSON."""

    if not isinstance(response, str) or not response.strip():
        raise ValueError("AI returned an empty response.")

    response = response.strip()

    if response.startswith("```"):
        response = re.sub(
            r"^```(?:json)?\s*",
            "",
            response,
            count=1,
            flags=re.IGNORECASE,
        )
        response = re.sub(r"\s*```$", "", response)

    start = response.find("{")

    if start == -1:
        raise ValueError("AI did not return valid JSON.")

    depth = 0
    in_string = False
    escaped = False

    for index in range(start, len(response)):
        char = response[index]

        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
        else:
            if char == '"':
                in_string = True
            elif char == "{":
                depth += 1
            elif char == "}":
                depth -= 1

                if depth == 0:
                    data = json.loads(response[start:index + 1])

                    if not isinstance(data, dict):
                        raise ValueError("AI JSON response must be an object.")

                    return data

    raise ValueError("AI returned incomplete JSON.")


def validate_generated_files(files: list) -> list:
    """Validate generated files before saving them."""

    if not isinstance(files, list) or not files:
        raise ValueError("AI did not generate any files.")

    if len(files) > MAX_FILES:
        raise ValueError(f"Maximum {MAX_FILES} files are allowed.")

    validated = []
    total_size = 0
    seen_paths = set()

    for item in files:

        if not isinstance(item, dict):
            raise ValueError("Invalid file entry.")

        path = item.get("path")
        content = item.get("content")

        if not isinstance(path, str) or not isinstance(content, str):
            raise ValueError("Each file needs a path and text content.")

        path = path.strip()

        if not path:
            raise ValueError("File path cannot be empty.")

        normalized_path = path.replace("\\", "/")
        parts = normalized_path.split("/")

        if (
            normalized_path.startswith("/")
            or ":" in normalized_path
            or any(part in ("", ".", "..") for part in parts)
        ):
            raise ValueError(f"Unsafe file path: {path}")

        if any(part.lower() in BLOCKED_NAMES for part in parts):
            raise ValueError(f"Blocked path: {path}")

        if any(part.startswith(".") for part in parts):
            raise ValueError(f"Hidden paths are not allowed: {path}")

        extension = "." + parts[-1].rsplit(".", 1)[-1].lower() if "." in parts[-1] else ""

        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError(f"File extension not allowed: {path}")

        path_key = normalized_path.lower()

        if path_key in seen_paths:
            raise ValueError(f"Duplicate file path: {path}")

        seen_paths.add(path_key)

        file_size = len(content.encode("utf-8"))

        if file_size > MAX_FILE_SIZE:
            raise ValueError(f"File is too large: {path}")

        total_size += file_size

        if total_size > MAX_TOTAL_SIZE:
            raise ValueError("Total generated code size exceeded.")

        validated.append({
            "path": normalized_path,
            "content": content,
        })

    return validated


async def generate_project_files(
    model: str,
    instructions: str,
    task: str,
    project_name: str,
    temperature: float = 0.2,
    overwrite: bool = False,
) -> dict[str, Any]:
    """
    Generate project source files using the configured AI model.

    Generated files are saved inside the secure NEXORA workspace.
    Generated code is NOT executed.
    """

    if not isinstance(task, str) or not task.strip():
        raise ValueError("Task description cannot be empty.")

    safe_project_name = clean_project_name(project_name)

    prompt = f"""
You are an expert software development AI agent.

Generate complete source code files for the following project.

PROJECT NAME:
{safe_project_name}

USER REQUIREMENT:
{task}

RULES:
1. Return ONLY valid JSON.
2. Do not use markdown code fences.
3. Do not include explanations outside JSON.
4. Generate complete source code, not pseudocode.
5. Generate a maximum of 10 files.
6. Every file must have a relative path.
7. Never generate .env files, credentials or secrets.
8. Never generate node_modules, virtual environments or .git files.
9. Do not include shell commands.
10. Keep code organized and readable.
11. Do not generate executable scripts such as .bat, .cmd, .ps1 or .sh.

Return this JSON structure:

{{
    "project_name": "{safe_project_name}",
    "files": [
        {{
            "path": "index.html",
            "content": "complete file content here"
        }}
    ]
}}
"""

    # Ask the AI model to generate the project.
    response = await generate_ai_response(
        model=model,
        instructions=instructions,
        message=prompt,
        temperature=temperature,
        chat_history=None,
    )

    # Parse the AI response.
    generated_data = extract_json(response)

    # Extract and validate generated files.
    generated_files = generated_data.get("files")

    if not isinstance(generated_files, list):
        raise ValueError("AI response must contain a files list.")

    files = validate_generated_files(generated_files)

    project_dir = safe_project_name

    # Validate all destination paths before writing.
    destinations = []

    for file in files:

        relative_path = f"{project_dir}/{file['path']}"

        safe_path = get_safe_path(relative_path)

        if safe_path.exists() and not overwrite:
            raise FileExistsError(
                f"File already exists: {relative_path}"
            )

        destinations.append(relative_path)

    # Save generated files inside the secure workspace.
    saved_files = []

    for file, relative_path in zip(files, destinations):

        result = write_file(
            relative_path,
            file["content"],
        )

        saved_files.append({
            "path": relative_path,
            "size": result["size"],
        })

    return {
        "success": True,
        "project_name": safe_project_name,
        "total_files": len(saved_files),
        "files": saved_files,
        "message": "AI project files generated successfully.",
    }
