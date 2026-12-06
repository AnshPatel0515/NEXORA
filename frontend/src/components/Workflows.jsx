
import { useEffect, useState } from "react";
import {
    Workflow, Plus, Search, Play, Pause, Pencil, Trash2,
    Bot, Clock, CheckCircle2, AlertCircle, X, ListChecks,
    Activity, Layers, RotateCcw
} from "lucide-react";

import "./Workflows.css";

const STORAGE_KEY = "nexora-workflows";

const initialWorkflows = [
    {
        id: 1,
        name: "Student Management Automation",
        description: "Automate student registration and record management.",
        agent: "CodeMaster",
        status: "Active",
        steps: [
            "Receive student details",
            "Validate student information",
            "Save student record",
            "Generate completion report"
        ],
        runs: 3,
        lastRun: "Not run yet"
    },
    {
        id: 2,
        name: "Research Automation",
        description: "Research a topic and generate a structured report.",
        agent: "Research Agent",
        status: "Draft",
        steps: [
            "Understand research topic",
            "Collect information",
            "Prepare final report"
        ],
        runs: 0,
        lastRun: "Not run yet"
    }
];

function Workflows() {
    const [workflows, setWorkflows] = useState(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved ? JSON.parse(saved) : initialWorkflows;
        } catch {
            return initialWorkflows;
        }
    });

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [message, setMessage] = useState("");

    const emptyForm = {
        name: "",
        description: "",
        agent: "",
        steps: []
    };

    const [form, setForm] = useState(emptyForm);
    const [stepInput, setStepInput] = useState("");

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workflows));
    }, [workflows]);

    const filteredWorkflows = workflows.filter((item) => {
        const matchesSearch =
            item.name.toLowerCase().includes(search.toLowerCase()) ||
            item.agent.toLowerCase().includes(search.toLowerCase());

        const matchesFilter =
            filter === "All" || item.status === filter;

        return matchesSearch && matchesFilter;
    });

    const totalRuns = workflows.reduce(
        (total, item) => total + (item.runs || 0), 0
    );

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setStepInput("");
        setShowModal(true);
    };

    const openEdit = (item) => {
        setEditingId(item.id);
        setForm({
            name: item.name,
            description: item.description,
            agent: item.agent,
            steps: [...item.steps]
        });
        setStepInput("");
        setShowModal(true);
    };

    const addStep = () => {
        const value = stepInput.trim();
        if (!value) return;

        setForm((previous) => ({
            ...previous,
            steps: [...previous.steps, value]
        }));

        setStepInput("");
    };

    const removeStep = (index) => {
        setForm((previous) => ({
            ...previous,
            steps: previous.steps.filter((_, i) => i !== index)
        }));
    };

    const saveWorkflow = (event) => {
        event.preventDefault();

        if (!form.name.trim()) {
            setMessage("Please enter a workflow name.");
            return;
        }

        if (!form.agent.trim()) {
            setMessage("Please enter an agent name.");
            return;
        }

        if (form.steps.length === 0) {
            setMessage("Please add at least one workflow step.");
            return;
        }

        if (editingId !== null) {
            setWorkflows((previous) =>
                previous.map((item) =>
                    item.id === editingId
                        ? { ...item, ...form }
                        : item
                )
            );
            setMessage("Workflow updated successfully.");
        } else {
            setWorkflows((previous) => [
                {
                    id: Date.now(),
                    ...form,
                    status: "Draft",
                    runs: 0,
                    lastRun: "Not run yet"
                },
                ...previous
            ]);
            setMessage("Workflow created successfully.");
        }

        setShowModal(false);
    };

    const deleteWorkflow = (id) => {
        if (!window.confirm("Are you sure you want to delete this workflow?")) {
            return;
        }

        setWorkflows((previous) =>
            previous.filter((item) => item.id !== id)
        );
        setMessage("Workflow deleted.");
    };

    const updateStatus = (id, status) => {
        setWorkflows((previous) =>
            previous.map((item) =>
                item.id === id ? { ...item, status } : item
            )
        );
    };

    // Frontend demonstration only. This does not execute a real AI agent.
    const runWorkflow = (id) => {
        setWorkflows((previous) =>
            previous.map((item) =>
                item.id === id
                    ? {
                        ...item,
                        status: "Completed",
                        runs: (item.runs || 0) + 1,
                        lastRun: new Date().toLocaleString()
                    }
                    : item
            )
        );

        setMessage("Demo run completed. No real agent was executed.");
    };

    const activeCount = workflows.filter(
        (item) => item.status === "Active"
    ).length;

    const completedCount = workflows.filter(
        (item) => item.status === "Completed"
    ).length;

    return (
        <div className="workflows-page">

            <div className="workflows-header">
                <div>
                    <div className="workflows-eyebrow">
                        <Workflow size={16} />
                        NEXORA AUTOMATION CENTER
                    </div>

                    <h1>Workflows</h1>

                    <p>
                        Design, organize and manage your AI agent workflows.
                    </p>
                </div>

                <button className="wf-primary-btn" onClick={openCreate}>
                    <Plus size={18} />
                    Create Workflow
                </button>
            </div>

            {message && (
                <div className="wf-message">
                    <span>{message}</span>
                    <button onClick={() => setMessage("")}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="wf-stats">

                <div className="wf-stat-card">
                    <div className="wf-stat-icon blue">
                        <Workflow />
                    </div>
                    <div>
                        <span>Total Workflows</span>
                        <h2>{workflows.length}</h2>
                    </div>
                </div>

                <div className="wf-stat-card">
                    <div className="wf-stat-icon purple">
                        <Activity />
                    </div>
                    <div>
                        <span>Active Workflows</span>
                        <h2>{activeCount}</h2>
                    </div>
                </div>

                <div className="wf-stat-card">
                    <div className="wf-stat-icon green">
                        <CheckCircle2 />
                    </div>
                    <div>
                        <span>Completed</span>
                        <h2>{completedCount}</h2>
                    </div>
                </div>

                <div className="wf-stat-card">
                    <div className="wf-stat-icon orange">
                        <RotateCcw />
                    </div>
                    <div>
                        <span>Total Runs</span>
                        <h2>{totalRuns}</h2>
                    </div>
                </div>

            </div>

            <div className="wf-toolbar">
                <div className="wf-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search workflows or agents..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    className="wf-filter"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                >
                    <option value="All">All Workflows</option>
                    <option value="Draft">Draft</option>
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                </select>
            </div>

            <div className="wf-section-heading">
                <div>
                    <h2>Your Workflows</h2>
                    <p>Manage your automation pipelines</p>
                </div>
                <span>{filteredWorkflows.length} workflows</span>
            </div>

            <div className="wf-grid">

                {filteredWorkflows.map((item) => (
                    <div className="wf-card" key={item.id}>

                        <div className="wf-card-top">
                            <div className="wf-card-icon">
                                <Workflow size={23} />
                            </div>

                            <span className={`wf-status ${item.status.toLowerCase()}`}>
                                {item.status}
                            </span>
                        </div>

                        <h3>{item.name}</h3>
                        <p className="wf-description">
                            {item.description || "No description provided."}
                        </p>

                        <div className="wf-agent">
                            <Bot size={17} />
                            <span>{item.agent}</span>
                        </div>

                        <div className="wf-step-summary">
                            <Layers size={16} />
                            {item.steps.length} workflow steps
                        </div>

                        <div className="wf-steps-preview">
                            {item.steps.slice(0, 3).map((step, index) => (
                                <div key={index} className="wf-step-row">
                                    <span>{index + 1}</span>
                                    <p>{step}</p>
                                </div>
                            ))}

                            {item.steps.length > 3 && (
                                <small>
                                    +{item.steps.length - 3} more steps
                                </small>
                            )}
                        </div>

                        <div className="wf-card-meta">
                            <span>
                                <RotateCcw size={14} />
                                {item.runs || 0} runs
                            </span>
                            <span>
                                <Clock size={14} />
                                {item.lastRun}
                            </span>
                        </div>

                        <div className="wf-card-actions">

                            <button
                                className="wf-run-btn"
                                onClick={() => runWorkflow(item.id)}
                                title="Demo run"
                            >
                                <Play size={15} />
                                Run Demo
                            </button>

                            {item.status === "Active" ? (
                                <button
                                    className="wf-action-icon"
                                    title="Pause"
                                    onClick={() => updateStatus(item.id, "Paused")}
                                >
                                    <Pause size={17} />
                                </button>
                            ) : (
                                <button
                                    className="wf-action-icon"
                                    title="Activate"
                                    onClick={() => updateStatus(item.id, "Active")}
                                >
                                    <Activity size={17} />
                                </button>
                            )}

                            <button
                                className="wf-action-icon"
                                title="Edit"
                                onClick={() => openEdit(item)}
                            >
                                <Pencil size={16} />
                            </button>

                            <button
                                className="wf-action-icon danger"
                                title="Delete"
                                onClick={() => deleteWorkflow(item.id)}
                            >
                                <Trash2 size={16} />
                            </button>

                        </div>

                    </div>
                ))}

                {filteredWorkflows.length === 0 && (
                    <div className="wf-empty">
                        <AlertCircle size={35} />
                        <h3>No workflows found</h3>
                        <p>Create a workflow or change your search filter.</p>
                        <button className="wf-primary-btn" onClick={openCreate}>
                            <Plus size={17} />
                            Create Workflow
                        </button>
                    </div>
                )}

            </div>

            {showModal && (
                <div
                    className="wf-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowModal(false);
                        }
                    }}
                >
                    <form className="wf-modal" onSubmit={saveWorkflow}>

                        <div className="wf-modal-header">
                            <div>
                                <h2>
                                    {editingId !== null
                                        ? "Edit Workflow"
                                        : "Create Workflow"}
                                </h2>
                                <p>Configure your workflow details and steps.</p>
                            </div>

                            <button
                                type="button"
                                className="wf-close"
                                onClick={() => setShowModal(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <label>Workflow Name *</label>
                        <input
                            className="wf-form-input"
                            placeholder="e.g. Research Automation"
                            value={form.name}
                            onChange={(e) =>
                                setForm({ ...form, name: e.target.value })
                            }
                            required
                        />

                        <label>Description</label>
                        <textarea
                            className="wf-form-input wf-textarea"
                            placeholder="Describe what this workflow should do..."
                            value={form.description}
                            onChange={(e) =>
                                setForm({ ...form, description: e.target.value })
                            }
                        />

                        <label>Assigned Agent *</label>
                        <input
                            className="wf-form-input"
                            placeholder="Enter your agent name"
                            value={form.agent}
                            onChange={(e) =>
                                setForm({ ...form, agent: e.target.value })
                            }
                            required
                        />

                        <label>Workflow Steps *</label>

                        <div className="wf-add-step">
                            <input
                                className="wf-form-input"
                                placeholder="Enter a workflow step..."
                                value={stepInput}
                                onChange={(e) => setStepInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        addStep();
                                    }
                                }}
                            />
                            <button
                                type="button"
                                className="wf-add-step-btn"
                                onClick={addStep}
                            >
                                <Plus size={18} />
                            </button>
                        </div>

                        <div className="wf-form-steps">
                            {form.steps.map((step, index) => (
                                <div className="wf-form-step" key={index}>
                                    <span>{index + 1}</span>
                                    <p>{step}</p>
                                    <button
                                        type="button"
                                        onClick={() => removeStep(index)}
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="wf-modal-actions">
                            <button
                                type="button"
                                className="wf-cancel-btn"
                                onClick={() => setShowModal(false)}
                            >
                                Cancel
                            </button>

                            <button type="submit" className="wf-primary-btn">
                                <CheckCircle2 size={17} />
                                {editingId !== null
                                    ? "Save Changes"
                                    : "Create Workflow"}
                            </button>
                        </div>

                    </form>
                </div>
            )}  

        </div>
    );
}

export default Workflows;
