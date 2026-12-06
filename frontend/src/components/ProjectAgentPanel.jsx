import { useEffect, useState } from "react";

import {
    Bot,
    Plus,
    Users,
    CheckCircle2,
    RefreshCw,
    Cpu,
    UserPlus,
    UserMinus,
    AlertCircle,
    Circle,
} from "lucide-react";

import {
    getAvailableProjectAgents,
    getAssignedProjectAgents,
    assignAgentsToProject,
    removeAgentFromProject,
} from "../Services/projectAgentService";

import "./ProjectAgentPanel.css";

function ProjectAgentPanel({ projectId }) {

    const [availableAgents, setAvailableAgents] = useState([]);
    const [assignedAgents, setAssignedAgents] = useState([]);

    const [selectedIds, setSelectedIds] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // CHECK AGENT STATUS
    const isAgentRunning = (agent) => {
        return agent?.status?.toLowerCase() === "running";
    };

    // GET AGENT DETAILS
    const getAgentDetails = (agentId) => {
        return availableAgents.find(
            (agent) => agent.id === agentId
        );
    };

    // LOAD AGENTS
    const loadAgents = async () => {

        try {

            setLoading(true);
            setError("");

            const [available, assigned] = await Promise.all([
                getAvailableProjectAgents(projectId),
                getAssignedProjectAgents(projectId),
            ]);

            setAvailableAgents(
                Array.isArray(available) ? available : []
            );

            setAssignedAgents(
                Array.isArray(assigned) ? assigned : []
            );

            setSelectedIds([]);

        } catch (err) {

            console.error("Project Agent Loading Error:", err);

            setError(
                err.message || "Unable to load project agents."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        if (projectId) {
            loadAgents();
        }

    }, [projectId]);

    // TOGGLE AGENT SELECTION
    const toggleAgent = (agentId) => {

        setSelectedIds((current) => {

            if (current.includes(agentId)) {

                return current.filter(
                    (id) => id !== agentId
                );

            }

            return [...current, agentId];

        });

    };

    // ASSIGN SELECTED AGENTS
    const handleAssignAgents = async () => {

        if (selectedIds.length === 0) return;

        try {

            setSaving(true);
            setError("");
            setSuccess("");

            await assignAgentsToProject(
                projectId,
                selectedIds
            );

            setSuccess(
                `${selectedIds.length} agent(s) assigned successfully.`
            );

            await loadAgents();

        } catch (err) {

            console.error("Agent Assignment Error:", err);

            setError(
                err.message || "Unable to assign agents."
            );

        } finally {

            setSaving(false);

        }

    };

    // REMOVE ASSIGNED AGENT
    const handleRemoveAgent = async (agentId) => {

        const confirmed = window.confirm(
            "Are you sure you want to remove this agent from the project?"
        );

        if (!confirmed) return;

        try {

            setSaving(true);
            setError("");
            setSuccess("");

            await removeAgentFromProject(
                projectId,
                agentId
            );

            setSuccess("Agent removed successfully.");

            await loadAgents();

        } catch (err) {

            console.error("Remove Agent Error:", err);

            setError(
                err.message || "Unable to remove agent."
            );

        } finally {

            setSaving(false);

        }

    };

    // STATUS BADGE
    const AgentStatus = ({ agent }) => {

        const running = isAgentRunning(agent);

        return (
            <span
                className={`pap-status-badge ${running ? "pap-running" : "pap-stopped"
                    }`}
            >
                <Circle size={8} fill="currentColor" />
                {running ? "Running" : "Stopped"}
            </span>
        );

    };

    return (

        <section className="project-agent-panel">

            {/* HEADER */}
            <div className="pap-header">

                <div className="pap-heading">

                    <div className="pap-icon">
                        <Users size={21} />
                    </div>

                    <div>
                        <h2>AI Agent Team</h2>

                        <p>
                            Assign specialized AI agents to this project.
                        </p>
                    </div>

                </div>

                <button
                    className="pap-refresh"
                    onClick={loadAgents}
                    disabled={loading || saving}
                    title="Refresh Agents"
                >
                    <RefreshCw size={16} />
                </button>

            </div>

            {/* STATUS MESSAGES */}
            {error && (

                <div className="pap-message pap-error">
                    <AlertCircle size={16} />
                    {error}
                </div>

            )}

            {success && (

                <div className="pap-message pap-success">
                    <CheckCircle2 size={16} />
                    {success}
                </div>

            )}

            {/* AGENT SUMMARY */}
            {!loading && (

                <div className="pap-agent-summary">

                    <div>
                        <span className="pap-summary-dot running-dot" />
                        Running:
                        <strong>
                            {
                                availableAgents.filter(
                                    isAgentRunning
                                ).length
                            }
                        </strong>
                    </div>

                    <div>
                        <span className="pap-summary-dot stopped-dot" />
                        Stopped:
                        <strong>
                            {
                                availableAgents.filter(
                                    (agent) => !isAgentRunning(agent)
                                ).length
                            }
                        </strong>
                    </div>

                    <div>
                        <Users size={14} />
                        Assigned:
                        <strong>{assignedAgents.length}</strong>
                    </div>

                </div>

            )}

            {/* ASSIGNED AGENTS */}
            <div className="pap-section">

                <div className="pap-section-heading">

                    <h3>Assigned Agents</h3>

                    <span className="pap-count">
                        {assignedAgents.length}
                    </span>

                </div>

                {loading ? (

                    <div className="pap-loading">
                        <RefreshCw size={18} />
                        Loading agents...
                    </div>

                ) : assignedAgents.length === 0 ? (

                    <div className="pap-empty">
                        <Bot size={27} />
                        <p>No agents assigned yet.</p>
                    </div>

                ) : (

                    <div className="pap-assigned-list">

                        {assignedAgents.map((assignment) => {

                            const agentId = assignment.agent_id;

                            const agent = getAgentDetails(agentId);

                            return (

                                <div
                                    className="pap-assigned-card"
                                    key={assignment.id}
                                >

                                    <div className="pap-agent-avatar">
                                        <Bot size={21} />
                                    </div>

                                    <div className="pap-agent-info">

                                        <h4>
                                            {agent?.name || `Agent #${agentId}`}
                                        </h4>

                                        <p>
                                            {agent?.role || "Assigned AI Agent"}
                                        </p>

                                        <span>
                                            {agent?.model || "AI Model"}
                                        </span>

                                        {agent && (
                                            <AgentStatus agent={agent} />
                                        )}

                                    </div>

                                    <button
                                        className="pap-remove-btn"
                                        onClick={() =>
                                            handleRemoveAgent(agentId)
                                        }
                                        disabled={saving}
                                        title="Remove Agent"
                                    >
                                        <UserMinus size={17} />
                                    </button>

                                </div>

                            );

                        })}

                    </div>

                )}

            </div>

            {/* AVAILABLE AGENTS */}
            <div className="pap-section">

                <div className="pap-section-heading">

                    <h3>Available Agents</h3>

                    <span className="pap-count">
                        {availableAgents.length}
                    </span>

                </div>

                {loading ? (

                    <div className="pap-loading">
                        Loading available agents...
                    </div>

                ) : availableAgents.length === 0 ? (

                    <div className="pap-empty">

                        <Bot size={27} />

                        <p>No available agents found.</p>

                        <small>
                            Create an agent from Agent Center first.
                        </small>

                    </div>

                ) : (

                    <div className="pap-available-list">

                        {availableAgents.map((agent) => {

                            const isAssigned = assignedAgents.some(
                                (item) => item.agent_id === agent.id
                            );

                            const isSelected = selectedIds.includes(
                                agent.id
                            );

                            const running = isAgentRunning(agent);

                            const disabled =
                                isAssigned || !running || saving;

                            return (

                                <button
                                    type="button"
                                    key={agent.id}
                                    className={`pap-available-card ${isSelected ? "selected" : ""
                                        } ${isAssigned ? "already-assigned" : ""
                                        } ${!running ? "agent-not-running" : ""
                                        }`}
                                    onClick={() => {
                                        if (!disabled) {
                                            toggleAgent(agent.id);
                                        }
                                    }}
                                    disabled={disabled}
                                >

                                    <div className="pap-agent-avatar">
                                        <Bot size={21} />
                                    </div>

                                    <div className="pap-agent-info">

                                        <h4>{agent.name}</h4>

                                        <p>{agent.role}</p>

                                        <span>
                                            <Cpu size={12} />
                                            {agent.model}
                                        </span>

                                        <AgentStatus agent={agent} />

                                    </div>

                                    {isAssigned ? (

                                        <CheckCircle2
                                            size={19}
                                            className="pap-assigned-check"
                                        />

                                    ) : isSelected ? (

                                        <CheckCircle2
                                            size={19}
                                            className="pap-selected-check"
                                        />

                                    ) : running ? (

                                        <Plus size={19} />

                                    ) : (

                                        <UserMinus
                                            size={18}
                                            className="pap-disabled-icon"
                                        />

                                    )}

                                </button>

                            );

                        })}

                    </div>

                )}

                {/* ASSIGN BUTTON */}
                {selectedIds.length > 0 && (

                    <button
                        className="pap-assign-btn"
                        onClick={handleAssignAgents}
                        disabled={saving}
                    >

                        <UserPlus size={17} />

                        {saving
                            ? "Assigning..."
                            : `Assign ${selectedIds.length} Agent(s)`}

                    </button>

                )}

                {!loading && (

                    <small className="pap-assignment-hint">
                        Only Running agents can be newly assigned.
                        Start stopped agents from Agent Center.
                    </small>

                )}

            </div>

        </section>

    );

}

export default ProjectAgentPanel;