const API_URL = "http://127.0.0.1:8000/api/v1/projects";

// AUTH HEADERS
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

// GET ALL AVAILABLE AGENTS FOR A PROJECT
export async function getAvailableProjectAgents(projectId) {
    const response = await fetch(
        `${API_URL}/${projectId}/available-agents`,
        {
            method: "GET",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}

// GET AGENTS ALREADY ASSIGNED TO PROJECT
export async function getAssignedProjectAgents(projectId) {
    const response = await fetch(
        `${API_URL}/${projectId}/agents`,
        {
            method: "GET",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}

// ASSIGN MULTIPLE AGENTS TO PROJECT
export async function assignAgentsToProject(projectId, agentIds) {
    const response = await fetch(
        `${API_URL}/${projectId}/agents`,
        {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({
                agent_ids: agentIds,
            }),
        }
    );

    return await handleResponse(response);
}

// REMOVE AGENT FROM PROJECT
export async function removeAgentFromProject(projectId, agentId) {
    const response = await fetch(
        `${API_URL}/${projectId}/agents/${agentId}`,
        {
            method: "DELETE",
            headers: getHeaders(),
        }
    );

    return await handleResponse(response);
}
