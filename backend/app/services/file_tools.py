import os
from pathlib import Path


# ==========================================
# NEXORA AGENT WORKSPACE
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[3]

WORKSPACE_DIR = (BASE_DIR / "agent_workspace").resolve()

WORKSPACE_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ==========================================
# SECURE PATH VALIDATION
# ==========================================

def get_safe_path(relative_path: str) -> Path:

    if not isinstance(relative_path, str) or not relative_path.strip():
        raise ValueError("File path cannot be empty.")

    requested_path = Path(relative_path)

    if requested_path.is_absolute():
        raise PermissionError("Absolute paths are not allowed.")

    if ".." in requested_path.parts:
        raise PermissionError("Directory traversal is not allowed.")

    safe_path = (WORKSPACE_DIR / requested_path).resolve()

    try:
        safe_path.relative_to(WORKSPACE_DIR)

    except ValueError:
        raise PermissionError(
            "Access outside NEXORA workspace is forbidden."
        )

    return safe_path


# ==========================================
# CREATE DIRECTORY
# ==========================================

def create_directory(relative_path: str):

    directory = get_safe_path(relative_path)

    directory.mkdir(
        parents=True,
        exist_ok=True
    )

    return {
        "success": True,
        "message": "Directory created successfully.",
        "path": relative_path
    }


# ==========================================
# CREATE OR WRITE FILE
# ==========================================

def write_file(
    relative_path: str,
    content: str
):

    file_path = get_safe_path(relative_path)

    if not isinstance(content, str):
        raise ValueError("File content must be text.")

    if file_path.exists() and file_path.is_dir():
        raise ValueError("Target path is a directory.")

    file_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    file_path.write_text(
        content,
        encoding="utf-8"
    )

    return {
        "success": True,
        "message": "File created or updated successfully.",
        "path": relative_path,
        "size": file_path.stat().st_size
    }


# ==========================================
# READ FILE
# ==========================================

def read_file(relative_path: str):

    file_path = get_safe_path(relative_path)

    if not file_path.exists():
        raise FileNotFoundError("File does not exist.")

    if not file_path.is_file():
        raise ValueError("Path is not a file.")

    return {
        "success": True,
        "path": relative_path,
        "content": file_path.read_text(
            encoding="utf-8"
        )
    }


# ==========================================
# LIST FILES AND DIRECTORIES
# ==========================================

def list_files(relative_path: str = "."):

    directory = get_safe_path(relative_path)

    if not directory.exists():
        raise FileNotFoundError("Directory does not exist.")

    if not directory.is_dir():
        raise ValueError("Path is not a directory.")

    items = []

    for item in sorted(directory.iterdir()):

        items.append({
            "name": item.name,
            "type": "directory" if item.is_dir() else "file"
        })

    return {
        "success": True,
        "path": relative_path,
        "items": items
    }


# ==========================================
# DELETE FILE
# ==========================================

def delete_file(relative_path: str):

    file_path = get_safe_path(relative_path)

    if not file_path.exists():
        raise FileNotFoundError("File does not exist.")

    if not file_path.is_file():
        raise ValueError("Only files can be deleted.")

    file_path.unlink()

    return {
        "success": True,
        "message": "File deleted successfully.",
        "path": relative_path
    }