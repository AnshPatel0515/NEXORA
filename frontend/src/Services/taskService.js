
const API_URL = "http://127.0.0.1:8000/api/v1/projects";

// GET AUTH TOKEN
function getHeaders() {
    const token = localStorage.getItem("nexora-token");

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
}

// HANDLE API RESPONSE
async function handleResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || `Request failed: ${response.status}`
        );
    }

    return data;
}

// GET ALL TASKS OF A PROJECT
export async function getProjectTasks(projectId) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks`,
        {
            method: "GET",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}

// CREATE NEW TASK
export async function createProjectTask(projectId, data) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks`,
        {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data),
        }
    );

    return await handleResponse(response);
}

// UPDATE TASK
export async function updateProjectTask(projectId, taskId, data) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks/${taskId}`,
        {
            method: "PATCH",
            headers: getHeaders(),
            body: JSON.stringify(data),
        }
    );

    return await handleResponse(response);
}

// DELETE TASK
export async function deleteProjectTask(projectId, taskId) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks/${taskId}`,
        {
            method: "DELETE",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}

// EXECUTE AI PROJECT TASK - CHAT MODE
export async function executeProjectTask(projectId, taskId) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks/${taskId}/execute`,
        {
            method: "POST",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}

// BUILD PROJECT - AUTONOMOUS BUILD MODE
export async function buildProjectTask(projectId, taskId) {
    const response = await fetch(
        `${API_URL}/${projectId}/tasks/${taskId}/build`,
        {
            method: "POST",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}
