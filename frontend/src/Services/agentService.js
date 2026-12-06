const API_URL = "http://127.0.0.1:8000/api/v1/agents";

// AUTH HEADERS
function getHeaders() {
    const token = localStorage.getItem("nexora-token");

    if (!token) {
        throw new Error("Please login first.");
    }

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };
}

// HANDLE API RESPONSE
async function handleResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        let errorMessage = "Something went wrong";

        if (Array.isArray(data.detail)) {
            errorMessage = data.detail
                .map((error) => `${error.loc?.join(" → ")}: ${error.msg}`)
                .join("\n");
        } else if (typeof data.detail === "string") {
            errorMessage = data.detail;
        }

        throw new Error(errorMessage);
    }

    return data;
}

// GET ALL AGENTS
export async function getAgents() {
    const response = await fetch(`${API_URL}/`, {
        method: "GET",
        headers: getHeaders()
    });

    return handleResponse(response);
}

// CREATE AGENT
export async function createAgent(agentData) {
    const response = await fetch(`${API_URL}/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(agentData)
    });

    return handleResponse(response);
}

// UPDATE AGENT
export async function updateAgent(id, agentData) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(agentData)
    });

    return handleResponse(response);
}

// START / STOP AGENT
export async function updateAgentStatus(id, status) {
    const response = await fetch(
        `${API_URL}/${id}/status?status=${encodeURIComponent(status)}`,
        {
            method: "PATCH",
            headers: getHeaders()
        }
    );

    return handleResponse(response);
}

// DELETE AGENT
export async function deleteAgent(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getHeaders()
    });

    return handleResponse(response);
}

// GET AGENT CHAT HISTORY
export async function getChatHistory(agentId) {
    const response = await fetch(
        `${API_URL}/${agentId}/messages`,
        {
            method: "GET",
            headers: getHeaders()
        }
    );

    return handleResponse(response);
}

// SEND CHAT MESSAGE
export async function sendChatMessage(agentId, content) {
    const response = await fetch(
        `${API_URL}/${agentId}/messages`,
        {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ content })
        }
    );

    return handleResponse(response);
}

// CLEAR AGENT CHAT
export async function clearAgentChat(agentId) {
    const response = await fetch(
        `${API_URL}/${agentId}/messages`,
        {
            method: "DELETE",
            headers: getHeaders()
        }
    );

    return handleResponse(response);
}