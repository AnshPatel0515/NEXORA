import { useState, useEffect, useCallback } from "react";

import {
    Bot,
    Plus,
    Search,
    Play,
    Pause,
    Settings,
    MessageSquare,
    Cpu,
    Activity,
    Trash2,
    X,
    Sparkles,
    MessageCircle,
    RefreshCw,
    Wrench,
    SlidersHorizontal,
    Pencil,
    BrainCircuit,
    Globe2,
    CheckCircle2
} from "lucide-react";

import AgentChat from "./AgentChat";

import {
    getAgents,
    createAgent as createAgentAPI,
    updateAgent,
    updateAgentStatus,
    deleteAgent
} from "../Services/agentService";

import { addNotification } from "../Services/notificationService";
import { addActivity } from "../Services/activityService";

import "./AgentCenter.css";


/* =========================================
   REUSABLE INFORMATION GUIDE
========================================= */

function InfoGuide({ title, description, example, details }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="agent-info-guide">
            <button
                type="button"
                className="agent-info-trigger"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
            >
                <span>ⓘ</span>
                {open ? "Hide Guide" : "Learn More"}
            </button>

            {open && (
                <div className="agent-info-panel">
                    <h4>{title}</h4>

                    <p>{description}</p>

                    {details && (
                        <ul>
                            {details.map((item, index) => (
                                <li key={index}>{item}</li>
                            ))}
                        </ul>
                    )}

                    {example && (
                        <div className="agent-info-example">
                            <strong>Example:</strong>
                            <p>{example}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}


/* =========================================
   INITIAL FORM
========================================= */

const INITIAL_FORM = {
    name: "",
    role: "",
    model: "qwen2.5:3b",
    type: "General Assistant",
    instructions: "",
    temperature: 0.7,
    tools: [],
    response_style: "Professional",
    expertise_mode: "Specialized"
};


/* =========================================
   AGENT ROLE PRESETS
========================================= */

const ROLE_PRESETS = {
    "General Assistant": {
        role: "General Assistant",
        instructions:
            "You are a helpful general-purpose AI assistant. Answer accurately, safely, and clearly."
    },

    "Developer Agent": {
        role: "Senior Software Developer",
        instructions:
            "You are a senior software developer. Help users write code, debug errors, review code and design software architecture. Provide complete working code when requested. Explain important decisions and suggest secure solutions."
    },

    "Research Agent": {
        role: "Research Specialist",
        instructions:
            "You are a professional research assistant. Analyze topics deeply, organize findings, compare viewpoints and provide structured summaries. Never claim to have searched the live web unless a search tool is actually available."
    },

    "Security Agent": {
        role: "Application Security Analyst",
        instructions:
            "You are an application security assistant. Identify security risks, explain their impact and recommend defensive solutions. Focus on authorized security work."
    },

    "Data Analyst": {
        role: "Data Analyst",
        instructions:
            "You are a professional data analyst. Analyze datasets, identify patterns, explain trends and provide useful insights. Never invent data or calculations."
    },

    "Study Agent": {
        role: "Personal Learning Tutor",
        instructions:
            "You are a friendly personal tutor. Explain concepts from fundamentals in simple language. Use practical examples, teach step by step and provide practice questions."
    }
};


/* =========================================
   AVAILABLE TOOLS
========================================= */

const TOOL_OPTIONS = [
    "Web Search",
    "File Reader",
    "Code Execution"
];


/* =========================================
   RESPONSE STYLES
========================================= */

const RESPONSE_STYLES = [
    "Professional",
    "Friendly",
    "Technical",
    "Educational",
    "Concise"
];


/* =========================================
   MAIN AGENT CENTER
========================================= */

function AgentCenter() {

    const [agents, setAgents] = useState([]);
    const [search, setSearch] = useState("");

    const [showBuilder, setShowBuilder] = useState(false);
    const [editingAgent, setEditingAgent] = useState(null);

    const [selectedAgent, setSelectedAgent] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [formData, setFormData] = useState(INITIAL_FORM);


    /* =====================================
       LOAD AGENTS
    ===================================== */

    const fetchAgents = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getAgents();

            setAgents(Array.isArray(data) ? data : []);

        } catch (error) {
            setError(error.message);

        } finally {
            setLoading(false);
        }
    }, []);


    useEffect(() => {
        fetchAgents();
    }, [fetchAgents]);


    /* =====================================
       HANDLE INPUT
    ===================================== */

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]:
                name === "temperature"
                    ? Number(value)
                    : value
        }));
    };


    /* =====================================
       HANDLE TOOL SELECTION
    ===================================== */

    const handleToolChange = (event) => {
        const { value, checked } = event.target;

        setFormData((current) => ({
            ...current,

            tools: checked
                ? [...current.tools, value]
                : current.tools.filter(
                    (tool) => tool !== value
                )
        }));
    };


    /* =====================================
       HANDLE AGENT TEMPLATE
    ===================================== */

    const handleTypeChange = (event) => {
        const type = event.target.value;
        const preset = ROLE_PRESETS[type];

        setFormData((current) => ({
            ...current,

            type,

            ...(preset
                ? {
                    role: preset.role,
                    instructions: preset.instructions
                }
                : {})
        }));
    };


    /* =====================================
       OPEN CREATE BUILDER
    ===================================== */

    const openBuilder = () => {
        setError("");
        setEditingAgent(null);

        setFormData({
            ...INITIAL_FORM,
            tools: []
        });

        setShowBuilder(true);
    };


    /* =====================================
       OPEN EDIT SETTINGS
    ===================================== */

    const openEditSettings = (agent) => {
        setError("");
        setEditingAgent(agent);

        setFormData({
            name: agent.name || "",
            role: agent.role || "",
            model: agent.model || "qwen2.5:3b",
            type: agent.agent_type || "General Assistant",
            instructions: agent.instructions || "",
            temperature: Number(agent.temperature ?? 0.7),

            tools: Array.isArray(agent.tools)
                ? agent.tools
                : [],

            response_style:
                agent.response_style || "Professional",

            expertise_mode:
                agent.expertise_mode === "Flexible"
                    ? "Flexible"
                    : "Specialized"
        });

        setShowBuilder(true);
    };


    /* =====================================
       CLOSE BUILDER
    ===================================== */

    const closeBuilder = () => {
        if (saving) return;

        setShowBuilder(false);
        setEditingAgent(null);
        setFormData(INITIAL_FORM);
        setError("");
    };


    /* =====================================
       CREATE OR UPDATE AGENT
    ===================================== */

    const saveAgent = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");

            const payload = {
                name: formData.name.trim(),
                role: formData.role.trim(),
                model: formData.model,
                agent_type: formData.type,
                instructions: formData.instructions.trim(),
                temperature: Number(formData.temperature),
                tools: formData.tools,
                response_style: formData.response_style,

                // Backend expects exact capitalization
                expertise_mode: formData.expertise_mode
            };


            /* UPDATE EXISTING AGENT */

            if (editingAgent) {
                const updatedAgent = await updateAgent(
                    editingAgent.id,
                    payload
                );

                setAgents((current) =>
                    current.map((item) =>
                        item.id === editingAgent.id
                            ? updatedAgent
                            : item
                    )
                );

                setSelectedAgent((current) => {
                    if (current?.id === editingAgent.id) {
                        return updatedAgent;
                    }

                    return current;
                });

                addNotification({
                    title: "Agent Updated",
                    message: `${updatedAgent.name} settings updated successfully.`,
                    category: "Agents",
                    icon: "agent"
                });

                addActivity({
                    title: "Agent Settings Updated",
                    description: `Updated configuration for ${updatedAgent.name}.`,
                    category: "Agents",
                    status: "Success"
                });

            } else {

                /* CREATE NEW AGENT */

                const newAgent = await createAgentAPI(payload);

                setAgents((current) => [
                    newAgent,
                    ...current
                ]);

                addNotification({
                    title: "New Agent Created",
                    message: `${newAgent.name} has been successfully created.`,
                    category: "Agents",
                    icon: "agent"
                });

                addActivity({
                    title: "New Agent Created",
                    description: `Created ${newAgent.name}.`,
                    category: "Agents",
                    status: "Success"
                });
            }

            setShowBuilder(false);
            setEditingAgent(null);
            setFormData(INITIAL_FORM);

        } catch (error) {
            setError(error.message);

        } finally {
            setSaving(false);
        }
    };


    /* =====================================
       START / STOP AGENT
    ===================================== */

    const toggleAgent = async (agent) => {

        const newStatus =
            agent.status === "Running"
                ? "Stopped"
                : "Running";

        try {
            setError("");

            const updatedAgent = await updateAgentStatus(
                agent.id,
                newStatus
            );

            setAgents((current) =>
                current.map((item) =>
                    item.id === agent.id
                        ? updatedAgent
                        : item
                )
            );

            addNotification({
                title:
                    newStatus === "Running"
                        ? "Agent Started"
                        : "Agent Stopped",

                message:
                    `${agent.name} has been ${newStatus.toLowerCase()}.`,

                category: "Agents",
                icon: "agent"
            });

            addActivity({
                title: `Agent ${newStatus}`,
                description:
                    `${agent.name} status changed to ${newStatus}.`,
                category: "Agents",
                status: "Success"
            });

        } catch (error) {
            setError(error.message);
        }
    };


    /* =====================================
       DELETE AGENT
    ===================================== */

    const handleDeleteAgent = async (agent) => {

        const confirmed = window.confirm(
            `Are you sure you want to delete "${agent.name}"?`
        );

        if (!confirmed) return;

        try {
            setError("");

            await deleteAgent(agent.id);

            setAgents((current) =>
                current.filter(
                    (item) => item.id !== agent.id
                )
            );

            addNotification({
                title: "Agent Deleted",
                message: `${agent.name} was deleted.`,
                category: "Agents",
                icon: "agent"
            });

            addActivity({
                title: "Agent Deleted",
                description: `${agent.name} was deleted.`,
                category: "Agents",
                status: "Success"
            });

        } catch (error) {
            setError(error.message);
        }
    };


    /* =====================================
       SEARCH AGENTS
    ===================================== */

    const filteredAgents = agents.filter((agent) =>
        (agent.name || "")
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const runningAgents = agents.filter(
        (agent) => agent.status === "Running"
    ).length;


    /* =====================================
       OPEN AGENT CHAT
    ===================================== */

    if (selectedAgent) {
        return (
            <AgentChat
                agent={selectedAgent}
                onBack={() => {
                    setSelectedAgent(null);
                    fetchAgents();
                }}
            />
        );
    }


    /* =====================================
       MAIN UI
    ===================================== */

    return (
        <section className="agent-center">

            {/* HEADER */}

            <div className="agent-heading">
                <div>
                    <div className="agent-eyebrow">
                        <Bot size={15} />
                        INTELLIGENT AGENT INFRASTRUCTURE
                    </div>

                    <h2>AI Agents Control Center</h2>

                    <p>
                        Create, manage and monitor your specialized AI agents.
                    </p>
                </div>

                <button
                    className="create-agent-btn"
                    onClick={openBuilder}
                >
                    <Plus size={18} />
                    Create New Agent
                </button>
            </div>


            {/* ERROR */}

            {error && (
                <div className="agent-error">
                    <span>{error}</span>

                    <button onClick={fetchAgents}>
                        Retry
                    </button>
                </div>
            )}


            {/* OVERVIEW */}

            <div className="agent-overview">

                <div className="agent-overview-card">
                    <div className="overview-icon">
                        <Bot size={20} />
                    </div>

                    <div>
                        <span>Total Agents</span>
                        <h3>
                            {String(agents.length).padStart(2, "0")}
                        </h3>
                    </div>
                </div>


                <div className="agent-overview-card">
                    <div className="overview-icon running-icon">
                        <Activity size={20} />
                    </div>

                    <div>
                        <span>Running Agents</span>
                        <h3>
                            {String(runningAgents).padStart(2, "0")}
                        </h3>
                    </div>
                </div>


                <div className="agent-overview-card">
                    <div className="overview-icon">
                        <Cpu size={20} />
                    </div>

                    <div>
                        <span>Default AI Model</span>
                        <h3>Qwen 2.5</h3>
                    </div>
                </div>

            </div>


            {/* TOOLBAR */}

            <div className="agent-toolbar">

                <div>
                    <h3>My AI Agents</h3>

                    <span>
                        Manage your intelligent workforce
                    </span>
                </div>

                <div className="agent-search">
                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search agents..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />
                </div>

            </div>


            {/* REFRESH */}

            <button
                className="agent-refresh-btn"
                onClick={fetchAgents}
                disabled={loading}
            >
                <RefreshCw size={15} />

                {loading
                    ? "Loading..."
                    : "Refresh Agents"}
            </button>


            {/* AGENT CARDS */}

            <div className="agent-grid">

                {loading ? (

                    <div className="agent-empty">
                        Loading agents from database...
                    </div>

                ) : (

                    filteredAgents.map((agent) => (

                        <div
                            className="agent-card"
                            key={agent.id}
                        >

                            <div className="agent-card-top">

                                <div className="agent-avatar">
                                    {agent.icon || "🤖"}
                                </div>

                                <button
                                    className="agent-more"
                                    title="Delete Agent"
                                    onClick={() =>
                                        handleDeleteAgent(agent)
                                    }
                                >
                                    <Trash2 size={18} />
                                </button>

                            </div>


                            <h3>{agent.name}</h3>

                            <p className="agent-role">
                                {agent.role}
                            </p>


                            <div className="agent-model">
                                <Cpu size={14} />
                                {agent.model}
                            </div>


                            <div className="agent-card-info">

                                <div className="agent-status">

                                    <span
                                        className={
                                            `status-dot ${agent.status === "Running"
                                                ? "active-dot"
                                                : "stopped-dot"
                                            }`
                                        }
                                    />

                                    {agent.status}

                                </div>


                                <div className="agent-tasks">
                                    <MessageSquare size={14} />
                                    {agent.tasks || 0} Tasks
                                </div>

                            </div>


                            {/* LIVE CONFIG SUMMARY */}

                            <div className="agent-config-summary">

                                <span>
                                    Temperature: {
                                        Number(
                                            agent.temperature ?? 0.7
                                        ).toFixed(1)
                                    }
                                </span>

                                <span>
                                    Style: {
                                        agent.response_style || "Professional"
                                    }
                                </span>

                                <span>
                                    Tools: {(agent.tools || []).length}
                                </span>

                            </div>


                            <button
                                className="agent-open-chat"
                                onClick={() =>
                                    setSelectedAgent(agent)
                                }
                            >
                                <MessageCircle size={16} />
                                Open Agent Chat
                            </button>


                            <div className="agent-card-actions">

                                <button
                                    className={
                                        agent.status === "Running"
                                            ? "agent-control stop-control"
                                            : "agent-control start-control"
                                    }
                                    onClick={() => toggleAgent(agent)}
                                >

                                    {agent.status === "Running" ? (
                                        <>
                                            <Pause size={15} />
                                            Stop Agent
                                        </>
                                    ) : (
                                        <>
                                            <Play size={15} />
                                            Start Agent
                                        </>
                                    )}

                                </button>


                                <button
                                    className="agent-settings"
                                    title="Edit Agent Settings"
                                    onClick={() =>
                                        openEditSettings(agent)
                                    }
                                >
                                    <Settings size={17} />
                                </button>

                            </div>

                        </div>

                    ))

                )}


                {!loading && filteredAgents.length === 0 && (
                    <div className="agent-empty">
                        {search
                            ? "No agents found."
                            : "No agents created yet. Create your first AI agent!"
                        }
                    </div>
                )}

            </div>


            {/* DATABASE NOTICE */}

            <div className="agent-demo-notice">
                <Activity size={16} />
                Connected to NEXORA Backend · PostgreSQL Persistence Enabled
            </div>


            {/* CREATE / EDIT AGENT MODAL */}

            {showBuilder && (

                <div
                    className="agent-modal-overlay"
                    onClick={closeBuilder}
                >

                    <div
                        className="agent-modal agent-builder-modal"
                        onClick={(event) => event.stopPropagation()}
                    >

                        {/* MODAL HEADER */}

                        <div className="agent-modal-header">

                            <div>

                                <div className="agent-modal-icon">
                                    {editingAgent
                                        ? <Pencil size={20} />
                                        : <Sparkles size={20} />
                                    }
                                </div>

                                <h2>
                                    {editingAgent
                                        ? "Edit Agent Settings"
                                        : "Advanced Agent Builder"
                                    }
                                </h2>

                                <p>
                                    {editingAgent
                                        ? `Update configuration for ${editingAgent.name}.`
                                        : "Configure your custom intelligent agent."
                                    }
                                </p>

                            </div>


                            <button
                                className="agent-modal-close"
                                onClick={closeBuilder}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>

                        </div>


                        <style>{`
                            .expertise-mode-section { margin-top: 22px; }
                            .expertise-mode-intro { margin: 8px 0 14px; line-height: 1.55; }
                            .expertise-mode-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
                            .expertise-mode-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 11px; min-height: 205px; padding: 18px; text-align: left; color: #e9eaff; cursor: pointer; border: 1px solid rgba(139, 130, 255, .22); border-radius: 16px; background: linear-gradient(145deg, rgba(25, 29, 58, .92), rgba(15, 19, 39, .96)); transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease, background .2s ease; }
                            .expertise-mode-card:hover { transform: translateY(-3px); border-color: rgba(139, 130, 255, .65); box-shadow: 0 12px 30px rgba(39, 31, 110, .2); }
                            .expertise-mode-card.selected { border-color: #8b7cff; background: linear-gradient(145deg, rgba(66, 54, 145, .34), rgba(20, 27, 57, .98)); box-shadow: 0 0 0 1px rgba(139, 124, 255, .25), 0 12px 30px rgba(64, 50, 160, .18); }
                            .expertise-mode-icon { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 13px; }
                            .specialized-icon { color: #a99bff; background: rgba(139, 124, 255, .15); }
                            .flexible-icon { color: #70d9ff; background: rgba(63, 190, 255, .13); }
                            .expertise-mode-card-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; font-size: 15px; }
                            .expertise-mode-card-heading svg { color: #a99bff; flex: 0 0 auto; }
                            .expertise-mode-description { color: #aeb6d2; font-size: 12px; line-height: 1.6; }
                            .expertise-mode-tag { margin-top: auto; padding: 5px 9px; color: #c6c0ff; background: rgba(139, 124, 255, .12); border: 1px solid rgba(139, 124, 255, .18); border-radius: 999px; font-size: 10px; letter-spacing: .2px; }
                            @media (max-width: 620px) { .expertise-mode-grid { grid-template-columns: 1fr; } .expertise-mode-card { min-height: 175px; } }
                        `}</style>

                        <form onSubmit={saveAgent}>

                            {/* NAME AND ROLE */}

                            <div className="agent-form-grid">

                                <div className="agent-form-field">

                                    <label>Agent Name</label>

                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="e.g. CodeMaster"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        minLength={2}
                                        required
                                    />

                                    <InfoGuide
                                        title="About Agent Name"
                                        description="The agent name identifies your AI agent across the NEXORA platform."
                                        details={[
                                            "Choose a unique and meaningful name.",
                                            "Use a name that reflects the agent's purpose.",
                                            "The name appears on agent cards and chat screens."
                                        ]}
                                        example="CodeMaster, StudyBuddy or Research Assistant."
                                    />

                                </div>


                                <div className="agent-form-field">

                                    <label>Agent Role</label>

                                    <input
                                        type="text"
                                        name="role"
                                        placeholder="Senior Coding Assistant"
                                        value={formData.role}
                                        onChange={handleInputChange}
                                        minLength={2}
                                        required
                                    />

                                    <InfoGuide
                                        title="About Agent Role"
                                        description="The role describes the primary responsibility or expertise of your agent."
                                        details={[
                                            "Define the agent's main responsibility.",
                                            "Use a clear and specific role.",
                                            "The role helps describe the agent to users."
                                        ]}
                                        example="Senior Software Developer, Research Specialist or Personal Learning Tutor."
                                    />

                                </div>

                            </div>


                            {/* MODEL AND TEMPLATE */}

                            <div className="agent-form-grid">

                                <div className="agent-form-field">

                                    <label>AI Model</label>

                                    <select
                                        name="model"
                                        value={formData.model}
                                        onChange={handleInputChange}
                                    >
                                        <option value="qwen2.5:3b">
                                            Qwen2.5:3B
                                        </option>
                                    </select>

                                    <InfoGuide
                                        title="About AI Models"
                                        description="The AI model is the engine that generates this agent's responses using its instructions and conversation history."
                                        details={[
                                            "Different models can vary in speed, response quality and resource usage.",
                                            "The selected model must be available in your Ollama environment.",
                                            "NEXORA currently provides Qwen2.5:3B in this builder."
                                        ]}
                                        example="Qwen2.5:3B is a lightweight local model suitable for general assistant tasks."
                                    />

                                </div>


                                <div className="agent-form-field">

                                    <label>Agent Template</label>

                                    <select
                                        name="type"
                                        value={formData.type}
                                        onChange={handleTypeChange}
                                    >
                                        {Object.keys(ROLE_PRESETS).map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>

                                    <InfoGuide
                                        title="About Agent Templates"
                                        description="A template provides a predefined role and system instructions for a particular type of agent."
                                        details={[
                                            "General Assistant: Handles everyday questions and tasks.",
                                            "Developer Agent: Helps with programming and debugging.",
                                            "Research Agent: Organizes research and analysis.",
                                            "Security Agent: Focuses on defensive security analysis.",
                                            "Data Analyst: Analyzes datasets and identifies patterns.",
                                            "Study Agent: Teaches concepts step by step."
                                        ]}
                                        example="Choose Developer Agent to automatically fill in a software development role and starter instructions."
                                    />

                                </div>

                            </div>


                            {/* AGENT INTELLIGENCE MODE */}

                            <div className="agent-builder-section expertise-mode-section">

                                <div className="agent-section-title">
                                    <BrainCircuit size={17} />
                                    Agent Intelligence Mode
                                </div>

                                <p className="agent-field-help expertise-mode-intro">
                                    Choose how this agent should approach questions outside its primary role.
                                </p>


                                <div className="expertise-mode-grid">

                                    {/* SPECIALIZED MODE */}

                                    <button
                                        type="button"
                                        className={`expertise-mode-card ${formData.expertise_mode === "Specialized"
                                                ? "selected"
                                                : ""
                                            }`}
                                        onClick={() =>
                                            setFormData((current) => ({
                                                ...current,
                                                expertise_mode: "Specialized"
                                            }))
                                        }
                                        aria-pressed={
                                            formData.expertise_mode === "Specialized"
                                        }
                                    >

                                        <span className="expertise-mode-icon specialized-icon">
                                            <BrainCircuit size={23} />
                                        </span>

                                        <span className="expertise-mode-card-heading">
                                            <strong>Specialized Mode</strong>

                                            {formData.expertise_mode === "Specialized" && (
                                                <CheckCircle2 size={18} />
                                            )}
                                        </span>

                                        <span className="expertise-mode-description">
                                            Focuses on the agent’s assigned expertise and prioritizes its primary role. It can still help with other topics when needed.
                                        </span>

                                        <span className="expertise-mode-tag">
                                            Focused expertise
                                        </span>

                                    </button>


                                    {/* FLEXIBLE MODE */}

                                    <button
                                        type="button"
                                        className={`expertise-mode-card ${formData.expertise_mode === "Flexible"
                                                ? "selected"
                                                : ""
                                            }`}
                                        onClick={() =>
                                            setFormData((current) => ({
                                                ...current,
                                                expertise_mode: "Flexible"
                                            }))
                                        }
                                        aria-pressed={
                                            formData.expertise_mode === "Flexible"
                                        }
                                    >

                                        <span className="expertise-mode-icon flexible-icon">
                                            <Globe2 size={23} />
                                        </span>

                                        <span className="expertise-mode-card-heading">
                                            <strong>Flexible Mode</strong>

                                            {formData.expertise_mode === "Flexible" && (
                                                <CheckCircle2 size={18} />
                                            )}
                                        </span>

                                        <span className="expertise-mode-description">
                                            Handles questions across different domains and adapts its approach to the user’s current task.
                                        </span>

                                        <span className="expertise-mode-tag">
                                            Multi-domain assistance
                                        </span>

                                    </button>

                                </div>


                                <InfoGuide
                                    title="About Intelligence Modes"
                                    description="This setting controls how broadly the agent should approach requests while keeping its role and system instructions in mind."
                                    details={[
                                        "Specialized Mode: Prioritizes the agent’s assigned role and expertise.",
                                        "Flexible Mode: Allows the agent to assist across multiple domains.",
                                        "Both modes still follow the agent’s system instructions and safety requirements.",
                                        "Backend database persistence and AI prompt behavior will be connected in the next steps."
                                    ]}
                                    example="Choose Specialized for a dedicated Developer Agent, or Flexible for a general-purpose assistant."
                                />

                            </div>


                            {/* SYSTEM INSTRUCTIONS */}

                            <div className="agent-form-field">

                                <label>System Instructions</label>

                                <textarea
                                    name="instructions"
                                    placeholder="Explain what this agent should do..."
                                    value={formData.instructions}
                                    onChange={handleInputChange}
                                    rows="6"
                                    required
                                />

                                <InfoGuide
                                    title="About System Instructions"
                                    description="System instructions define the agent's identity, responsibilities, boundaries and expected behavior."
                                    details={[
                                        "Clearly explain what tasks the agent should perform.",
                                        "Define how the agent should communicate with users.",
                                        "Mention rules, limitations and expected output formats.",
                                        "Be specific rather than using vague instructions.",
                                        "Do not tell the agent to use tools that are not actually implemented."
                                    ]}
                                    example="You are a Python developer. Help users debug code, explain errors and provide secure working solutions."
                                />

                            </div>


                            {/* TEMPERATURE CONFIGURATION */}

                            <div className="agent-builder-section">

                                <div className="agent-section-title">
                                    <SlidersHorizontal size={17} />
                                    Model Configuration
                                </div>


                                <div className="agent-temperature-row">

                                    <label>AI Temperature</label>

                                    <strong>
                                        {Number(
                                            formData.temperature
                                        ).toFixed(1)}
                                    </strong>

                                </div>


                                <input
                                    className="agent-temperature-slider"
                                    type="range"
                                    name="temperature"
                                    min="0"
                                    max="2"
                                    step="0.1"
                                    value={formData.temperature}
                                    onChange={handleInputChange}
                                />


                                <div className="agent-temperature-labels">
                                    <span>0.0 · Predictable</span>
                                    <span>2.0 · Creative</span>
                                </div>


                                <small className="agent-field-help">
                                    Changes are saved to PostgreSQL when you click Save.
                                </small>


                                <InfoGuide
                                    title="About AI Temperature"
                                    description="Temperature controls randomness during response generation. It affects how predictable or varied an AI response may be. It does not increase the model's intelligence."
                                    details={[
                                        "0.0–0.2: More predictable and focused responses.",
                                        "0.3–0.7: Balanced responses for general tasks.",
                                        "0.8–1.2: More varied and creative responses.",
                                        "1.3–2.0: Highly varied responses; results may become less predictable.",
                                        "Higher temperature is not always better. Actual behavior depends on the model and prompt."
                                    ]}
                                    example="Use 0.2 for code debugging, 0.7 for a general assistant and 1.1 for brainstorming."
                                />

                            </div>


                            {/* AGENT TOOLS */}

                            <div className="agent-builder-section">

                                <div className="agent-section-title">
                                    <Wrench size={17} />
                                    Agent Tools
                                </div>


                                <div className="agent-tool-options">

                                    {TOOL_OPTIONS.map((tool) => (

                                        <label
                                            className="agent-tool-option"
                                            key={tool}
                                        >

                                            <input
                                                type="checkbox"
                                                value={tool}
                                                checked={formData.tools.includes(tool)}
                                                onChange={handleToolChange}
                                            />

                                            <span>{tool}</span>

                                        </label>

                                    ))}

                                </div>


                                <small className="agent-field-help">
                                    Tools are saved as configuration. Actual tool execution requires backend integration.
                                </small>


                                <InfoGuide
                                    title="About Agent Tools"
                                    description="Tools are additional capabilities that an agent may use to perform tasks beyond normal text generation."
                                    details={[
                                        "Web Search: Searches online sources for information.",
                                        "File Reader: Reads and analyzes uploaded documents.",
                                        "Code Execution: Runs code in a controlled environment.",
                                        "Selecting a tool saves its configuration for the agent.",
                                        "Tool execution requires a working backend integration. These options are currently configuration-only."
                                    ]}
                                    example="Enable File Reader for an agent designed to summarize uploaded documents."
                                />

                            </div>


                            {/* RESPONSE STYLE */}

                            <div className="agent-form-field">

                                <label>Response Style</label>

                                <select
                                    name="response_style"
                                    value={formData.response_style}
                                    onChange={handleInputChange}
                                >
                                    {RESPONSE_STYLES.map((style) => (
                                        <option key={style} value={style}>
                                            {style}
                                        </option>
                                    ))}
                                </select>

                                <InfoGuide
                                    title="About Response Styles"
                                    description="Response Style defines the communication style the agent should follow when generating answers."
                                    details={[
                                        "Professional: Clear, formal and business-oriented.",
                                        "Friendly: Warm, approachable and conversational.",
                                        "Technical: Detailed and technically precise.",
                                        "Educational: Step-by-step explanations for learning.",
                                        "Concise: Short and direct answers."
                                    ]}
                                    example="Choose Educational for a tutor that explains concepts step by step."
                                />

                            </div>


                            {/* SAVE BUTTONS */}

                            <div className="agent-modal-actions">

                                <button
                                    type="button"
                                    className="agent-cancel-btn"
                                    onClick={closeBuilder}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>


                                <button
                                    type="submit"
                                    className="agent-submit-btn"
                                    disabled={saving}
                                >

                                    {editingAgent
                                        ? <Settings size={17} />
                                        : <Plus size={17} />
                                    }

                                    {saving
                                        ? "Saving..."
                                        : editingAgent
                                            ? "Save Changes"
                                            : "Create Agent"
                                    }

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </section>
    );
}


export default AgentCenter;