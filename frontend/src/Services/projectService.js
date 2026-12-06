const API_URL = "http://127.0.0.1:8000/api/v1/projects";

// GET AUTH TOKEN
function getHeaders() {
    const token = localStorage.getItem("nexora-token");

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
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

// GET ALL PROJECTS
export async function getProjects() {
    const response = await fetch(`${API_URL}/`, {
        method: "GET",
        headers: getHeaders()
    });

    return await handleResponse(response);
}

// CREATE PROJECT
export async function createProject(data) {
    const response = await fetch(`${API_URL}/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(data)
    });

    return await handleResponse(response);
}

// UPDATE PROJECT
export async function updateProject(id, data) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(data)
    });

    return await handleResponse(response);
}

// DELETE PROJECT
export async function deleteProject(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getHeaders()
    });

    return await handleResponse(response);
}