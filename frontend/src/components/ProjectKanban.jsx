
import { useEffect, useState } from "react";

import {
    ArrowLeft,
    Plus,
    Search,
    Calendar,
    Bot,
    Circle,
    X,
    RefreshCw,
    AlertCircle,
    Play,
    LoaderCircle,
    CheckCircle2,
    XCircle,
    Eye,
    FileText,
} from "lucide-react";

import {
    getProjectTasks,
    createProjectTask,
    updateProjectTask,
    deleteProjectTask,
    executeProjectTask,
    buildProjectTask,
} from "../Services/taskService";

import {
    getAvailableProjectAgents,
    getAssignedProjectAgents,
} from "../Services/projectAgentService";

import ProjectAgentPanel from "./ProjectAgentPanel";
import "./ProjectKanban.css";

const COLUMNS = [
    { id: "Todo", title: "To Do", color: "todo" },
    { id: "In Progress", title: "In Progress", color: "progress" },
    { id: "Review", title: "Review", color: "review" },
    { id: "Completed", title: "Completed", color: "completed" },
];

function ProjectKanban({ project, onBack }) {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [draggedTask, setDraggedTask] = useState(null);

    // PROJECT AGENTS
    const [projectAgents, setProjectAgents] = useState([]);
    const [loadingAgents, setLoadingAgents] = useState(true);

    // AI EXECUTION AND BUILDING
    const [executingTasks, setExecutingTasks] = useState([]);
    const [buildingTasks, setBuildingTasks] = useState([]);
    const [resultTask, setResultTask] = useState(null);

    // TASK FORM
    const [form, setForm] = useState({
        title: "",
        description: "",
        priority: "Medium",
        due_date: "",
        assigned_agent_id: "",
    });

    // LOAD TASKS AND AGENTS
    useEffect(() => {
        if (project?.id) {
            loadTasks();
            loadProjectAgents();
        }
    }, [project?.id]);

    // LOAD PROJECT TASKS
    const loadTasks = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getProjectTasks(project.id);
            setTasks(data);
        } catch (err) {
            console.error("Load Tasks Error:", err);
            setError(err.message || "Unable to load tasks.");
        } finally {
            setLoading(false);
        }
    };

    // LOAD ASSIGNED PROJECT AGENTS
    const loadProjectAgents = async () => {
        try {
            setLoadingAgents(true);

            const [available, assigned] = await Promise.all([
                getAvailableProjectAgents(project.id),
                getAssignedProjectAgents(project.id),
            ]);

            const assignedIds = new Set(
                assigned.map((item) => item.agent_id)
            );

            const agents = available.filter((agent) =>
                assignedIds.has(agent.id)
            );

            setProjectAgents(agents);
        } catch (err) {
            console.error("Load Project Agents Error:", err);
            setProjectAgents([]);
        } finally {
            setLoadingAgents(false);
        }
    };

    // GET AGENT NAME
    const getAgentName = (agentId) => {
        if (!agentId) return "Unassigned";

        const agent = projectAgents.find(
            (item) => item.id === Number(agentId)
        );

        return agent ? agent.name : `Agent #${agentId}`;
    };

    // CHECK WHETHER AGENT IS RUNNING
    const isAgentRunning = (agent) => {
        return agent?.status?.toLowerCase() === "running";
    };

    // CHECK TASK EXECUTION
    const isTaskExecuting = (taskId) => {
        return executingTasks.includes(taskId);
    };

    // TASK STATISTICS
    const totalTasks = tasks.length;

    const completedTasks = tasks.filter(
        (task) => task.status === "Completed"
    ).length;

    const progress = totalTasks
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

    // SEARCH
    const filteredTasks = tasks.filter((task) =>
        task.title.toLowerCase().includes(search.toLowerCase())
    );

    // RESET FORM
    const resetForm = () => {
        setForm({
            title: "",
            description: "",
            priority: "Medium",
            due_date: "",
            assigned_agent_id: "",
        });
    };

    // OPEN CREATE TASK MODAL
    const openCreateModal = () => {
        resetForm();
        setError("");
        setShowModal(true);
    };

    // CREATE TASK
    const handleCreateTask = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");

            const newTask = await createProjectTask(project.id, {
                title: form.title.trim(),
                description: form.description,
                priority: form.priority,
                due_date: form.due_date || null,
                status: "Todo",
                assigned_agent_id: form.assigned_agent_id
                    ? Number(form.assigned_agent_id)
                    : null,
            });

            setTasks((current) => [newTask, ...current]);
            resetForm();
            setShowModal(false);
        } catch (err) {
            console.error("Create Task Error:", err);
            setError(err.message || "Unable to create task.");
        } finally {
            setSaving(false);
        }
    };

    // UPDATE TASK STATUS
    const changeTaskStatus = async (task, newStatus) => {
        if (task.status === newStatus) return;

        try {
            setError("");

            const updatedTask = await updateProjectTask(
                project.id,
                task.id,
                { status: newStatus }
            );

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id ? updatedTask : item
                )
            );
        } catch (err) {
            console.error("Update Task Error:", err);
            setError(err.message || "Unable to update task.");
        }
    };

    // UPDATE TASK AGENT
    const changeTaskAgent = async (task, agentId) => {
        const newAgentId = agentId ? Number(agentId) : null;

        if (task.assigned_agent_id === newAgentId) return;

        try {
            setError("");

            const updatedTask = await updateProjectTask(
                project.id,
                task.id,
                {
                    assigned_agent_id: newAgentId,
                }
            );

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id ? updatedTask : item
                )
            );
        } catch (err) {
            console.error("Update Task Agent Error:", err);
            setError(err.message || "Unable to update assigned agent.");
        }
    };

    // DELETE TASK
    const handleDeleteTask = async (taskId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        try {
            setError("");

            await deleteProjectTask(project.id, taskId);

            setTasks((current) =>
                current.filter((task) => task.id !== taskId)
            );
        } catch (err) {
            console.error("Delete Task Error:", err);
            setError(err.message || "Unable to delete task.");
        }
    };

    // EXECUTE AI TASK
    const handleExecuteTask = async (task) => {
        if (!task.assigned_agent_id) {
            setError("Please assign an AI agent before execution.");
            return;
        }

        if (
            task.execution_status === "Running" ||
            executingTasks.includes(task.id) ||
            buildingTasks.includes(task.id)
        ) {
            return;
        }

        if (task.execution_status === "Completed") {
            setError("This task is already completed by AI.");
            return;
        }

        try {
            setError("");

            setExecutingTasks((current) => [
                ...current,
                task.id,
            ]);

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id
                        ? {
                            ...item,
                            execution_status: "Running",
                            execution_error: null,
                        }
                        : item
                )
            );

            const updatedTask = await executeProjectTask(
                project.id,
                task.id
            );

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id ? updatedTask : item
                )
            );

            if (updatedTask.execution_status === "Failed") {
                setError(
                    updatedTask.execution_error ||
                    "AI task execution failed."
                );
            }
        } catch (err) {
            console.error("AI Execution Error:", err);

            setError(
                err.message || "Unable to execute AI task."
            );

            try {
                const latestTasks = await getProjectTasks(project.id);
                setTasks(latestTasks);
            } catch (reloadError) {
                console.error("Task Reload Error:", reloadError);
            }
        } finally {
            setExecutingTasks((current) =>
                current.filter((id) => id !== task.id)
            );
        }
    };

    // BUILD PROJECT WITH AI AGENT
    const handleBuildProject = async (task) => {
        if (!task.assigned_agent_id) {
            setError("Please assign an AI agent before building.");
            return;
        }

        if (
            buildingTasks.includes(task.id) ||
            executingTasks.includes(task.id)
        ) {
            return;
        }

        const agent = projectAgents.find(
            (item) => item.id === Number(task.assigned_agent_id)
        );

        if (!agent || !isAgentRunning(agent)) {
            setError(
                "The assigned AI agent must be running before building."
            );
            return;
        }

        try {
            setError("");

            setBuildingTasks((current) => [
                ...current,
                task.id,
            ]);

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id
                        ? {
                            ...item,
                            execution_status: "Running",
                            execution_error: null,
                        }
                        : item
                )
            );

            const updatedTask = await buildProjectTask(
                project.id,
                task.id
            );

            setTasks((current) =>
                current.map((item) =>
                    item.id === task.id ? updatedTask : item
                )
            );

            if (updatedTask.execution_status === "Failed") {
                setError(
                    updatedTask.execution_error ||
                    "AI project build failed."
                );
            } else {
                setResultTask(updatedTask);
            }
        } catch (err) {
            console.error("AI Build Error:", err);

            setError(
                err.message || "Unable to build project with AI."
            );

            try {
                const latestTasks = await getProjectTasks(project.id);
                setTasks(latestTasks);
            } catch (reloadError) {
                console.error("Task Reload Error:", reloadError);
            }
        } finally {
            setBuildingTasks((current) =>
                current.filter((id) => id !== task.id)
            );
        }
    };

    // DRAG START
    const handleDragStart = (event, task) => {
        setDraggedTask(task);

        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(task.id));
    };

    // DROP TASK INTO COLUMN
    const handleDrop = async (event, status) => {
        event.preventDefault();

        const taskId = Number(
            event.dataTransfer.getData("text/plain")
        );

        const task = tasks.find((item) => item.id === taskId);

        if (task) {
            await changeTaskStatus(task, status);
        }

        setDraggedTask(null);
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "No deadline";

        return new Date(`${date}T00:00:00`).toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short",
                year: "numeric",
            }
        );
    };

    // EXECUTION STATUS BADGE
    const ExecutionBadge = ({ status }) => {
        const badgeStyles = {
            Pending: {
                color: "#94a3b8",
                background: "rgba(148,163,184,0.12)",
                label: "Not Executed",
            },
            Running: {
                color: "#60a5fa",
                background: "rgba(59,130,246,0.12)",
                label: "AI Running",
            },
            Completed: {
                color: "#4ade80",
                background: "rgba(34,197,94,0.12)",
                label: "AI Completed",
            },
            Failed: {
                color: "#f87171",
                background: "rgba(239,68,68,0.12)",
                label: "AI Failed",
            },
        };

        const config = badgeStyles[status] || badgeStyles.Pending;

        return (
            <span
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 10px",
                    borderRadius: "20px",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: config.color,
                    background: config.background,
                    marginTop: "12px",
                }}
            >
                {status === "Running" && (
                    <LoaderCircle
                        size={13}
                        className="ai-execution-spinner"
                    />
                )}

                {status === "Completed" && <CheckCircle2 size={13} />}
                {status === "Failed" && <XCircle size={13} />}

                {status !== "Running" &&
                    status !== "Completed" &&
                    status !== "Failed" && <Circle size={11} />}

                {config.label}
            </span>
        );
    };

    return (
        <section className="kanban-page">

            {/* HEADER */}
            <div className="kanban-header">
                <div>
                    <button
                        className="kanban-back-btn"
                        onClick={onBack}
                    >
                        <ArrowLeft size={17} />
                        Back to Projects
                    </button>

                    <div className="kanban-eyebrow">
                        <Circle size={9} />
                        PROJECT WORKSPACE
                    </div>

                    <h1>{project?.name}</h1>

                    <p>
                        Manage tasks, coordinate agents and track project progress.
                    </p>
                </div>

                <div className="kanban-header-actions">
                    <button
                        className="kanban-refresh-btn"
                        onClick={() => {
                            loadTasks();
                            loadProjectAgents();
                        }}
                        title="Refresh Tasks"
                    >
                        <RefreshCw size={17} />
                    </button>

                    <button
                        className="kanban-create-btn"
                        onClick={openCreateModal}
                    >
                        <Plus size={18} />
                        New Task
                    </button>
                </div>
            </div>

            {/* AI AGENT ASSIGNMENT PANEL */}
            <ProjectAgentPanel projectId={project.id} />

            {/* PROJECT OVERVIEW */}
            <div className="kanban-overview">
                <div className="kanban-overview-info">
                    <span>PROJECT PROGRESS</span>
                    <strong>{progress}%</strong>

                    <div className="kanban-progress-track">
                        <div
                            className="kanban-progress-fill"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <small>
                        {completedTasks} of {totalTasks} tasks completed
                    </small>
                </div>

                <div className="kanban-overview-stat">
                    <span>Total Tasks</span>
                    <strong>{totalTasks}</strong>
                </div>

                <div className="kanban-overview-stat">
                    <span>Completed</span>
                    <strong>{completedTasks}</strong>
                </div>
            </div>

            {/* TOOLBAR */}
            <div className="kanban-toolbar">
                <div>
                    <h2>Task Board</h2>
                    <p>Drag and drop tasks to update their status.</p>
                </div>

                <div className="kanban-search">
                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search tasks..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />
                </div>
            </div>

            {/* ERROR */}
            {error && (
                <div className="kanban-error">
                    <AlertCircle size={17} />
                    {error}
                </div>
            )}

            {/* BOARD */}
            {loading ? (
                <div className="kanban-loading">
                    <RefreshCw size={24} />
                    <p>Loading project tasks...</p>
                </div>
            ) : (
                <div className="kanban-board">
                    {COLUMNS.map((column) => {
                        const columnTasks = filteredTasks.filter(
                            (task) => task.status === column.id
                        );

                        return (
                            <div
                                key={column.id}
                                className={`kanban-column ${column.color}`}
                                onDragOver={handleDragOver}
                                onDrop={(event) =>
                                    handleDrop(event, column.id)
                                }
                            >
                                <div className="kanban-column-header">
                                    <div className="kanban-column-title">
                                        <span className="kanban-column-dot" />
                                        <h3>{column.title}</h3>

                                        <span className="kanban-count">
                                            {columnTasks.length}
                                        </span>
                                    </div>

                                    <button
                                        className="kanban-column-add"
                                        onClick={openCreateModal}
                                        title="Add Task"
                                    >
                                        <Plus size={17} />
                                    </button>
                                </div>

                                <div className="kanban-task-list">
                                    {columnTasks.map((task) => {
                                        const executing = isTaskExecuting(task.id);
                                        const building = buildingTasks.includes(task.id);

                                        const agent = projectAgents.find(
                                            (item) =>
                                                item.id === Number(task.assigned_agent_id)
                                        );

                                        const agentRunning =
                                            agent && isAgentRunning(agent);

                                        const canExecute =
                                            task.assigned_agent_id &&
                                            agentRunning &&
                                            !executing &&
                                            !building &&
                                            task.execution_status !== "Running" &&
                                            task.execution_status !== "Completed";

                                        const canBuild =
                                            task.assigned_agent_id &&
                                            agentRunning &&
                                            !executing &&
                                            !building &&
                                            task.execution_status !== "Running";

                                        return (
                                            <article
                                                key={task.id}
                                                className={`kanban-task-card ${draggedTask?.id === task.id
                                                        ? "dragging"
                                                        : ""
                                                    }`}
                                                draggable={!executing && !building}
                                                onDragStart={(event) =>
                                                    handleDragStart(event, task)
                                                }
                                                onDragEnd={() =>
                                                    setDraggedTask(null)
                                                }
                                            >
                                                <div className="kanban-task-top">
                                                    <span
                                                        className={`kanban-priority ${task.priority.toLowerCase()}`}
                                                    >
                                                        {task.priority}
                                                    </span>

                                                    <button
                                                        className="kanban-task-delete"
                                                        onClick={() =>
                                                            handleDeleteTask(task.id)
                                                        }
                                                        title="Delete Task"
                                                        disabled={executing || building}
                                                    >
                                                        <X size={15} />
                                                    </button>
                                                </div>

                                                <h4>{task.title}</h4>

                                                {task.description && (
                                                    <p className="kanban-task-description">
                                                        {task.description}
                                                    </p>
                                                )}

                                                {/* TASK META */}
                                                <div className="kanban-task-meta">
                                                    <span>
                                                        <Calendar size={13} />
                                                        {formatDate(task.due_date)}
                                                    </span>

                                                    <span>
                                                        <Bot size={14} />
                                                        {getAgentName(task.assigned_agent_id)}
                                                    </span>
                                                </div>

                                                {/* TASK FOOTER */}
                                                <div className="kanban-task-footer">
                                                    <select
                                                        value={task.status}
                                                        onChange={(event) =>
                                                            changeTaskStatus(
                                                                task,
                                                                event.target.value
                                                            )
                                                        }
                                                        aria-label="Change task status"
                                                        disabled={executing || building}
                                                    >
                                                        {COLUMNS.map((item) => (
                                                            <option
                                                                key={item.id}
                                                                value={item.id}
                                                            >
                                                                {item.title}
                                                            </option>
                                                        ))}
                                                    </select>

                                                    <span className="kanban-task-id">
                                                        TASK-{task.id}
                                                    </span>
                                                </div>

                                                {/* AGENT ASSIGNMENT */}
                                                <div className="task-agent-assignment">
                                                    <label>
                                                        <Bot size={14} />
                                                        Assigned Agent
                                                    </label>

                                                    <select
                                                        value={task.assigned_agent_id ?? ""}
                                                        onChange={(event) =>
                                                            changeTaskAgent(
                                                                task,
                                                                event.target.value
                                                            )
                                                        }
                                                        aria-label="Assign agent to task"
                                                        disabled={loadingAgents || executing || building}
                                                    >
                                                        <option value="">
                                                            Unassigned
                                                        </option>

                                                        {projectAgents.map((agentItem) => (
                                                            <option
                                                                key={agentItem.id}
                                                                value={agentItem.id}
                                                                disabled={!isAgentRunning(agentItem)}
                                                            >
                                                                {agentItem.name}
                                                                {isAgentRunning(agentItem)
                                                                    ? " (Running)"
                                                                    : " (Stopped)"}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* AI EXECUTION STATUS */}
                                                <div>
                                                    <ExecutionBadge
                                                        status={
                                                            executing || building
                                                                ? "Running"
                                                                : task.execution_status || "Pending"
                                                        }
                                                    />
                                                </div>

                                                {/* BUILD PROJECT BUTTON */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleBuildProject(task)}
                                                    disabled={!canBuild}
                                                    style={{
                                                        width: "100%",
                                                        marginTop: "12px",
                                                        padding: "11px 14px",
                                                        borderRadius: "10px",
                                                        border: "1px solid rgba(16,185,129,0.4)",
                                                        background: canBuild
                                                            ? "linear-gradient(135deg, #059669, #0f766e)"
                                                            : "rgba(100,100,120,0.12)",
                                                        color: canBuild ? "#fff" : "#888",
                                                        display: "flex",
                                                        justifyContent: "center",
                                                        alignItems: "center",
                                                        gap: "8px",
                                                        fontWeight: 700,
                                                        fontSize: "12px",
                                                        cursor: canBuild ? "pointer" : "not-allowed",
                                                        opacity: canBuild ? 1 : 0.65,
                                                    }}
                                                >
                                                    {building ? (
                                                        <>
                                                            <LoaderCircle
                                                                size={16}
                                                                className="ai-execution-spinner"
                                                            />
                                                            Building Project...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <FileText size={16} />
                                                            Build Project Files
                                                        </>
                                                    )}
                                                </button>

                                                {/* AI EXECUTE BUTTON */}
                                                <button
                                                    type="button"
                                                    onClick={() => handleExecuteTask(task)}
                                                    disabled={!canExecute}
                                                    style={{
                                                        width: "100%",
                                                        marginTop: "12px",
                                                        padding: "11px 14px",
                                                        borderRadius: "10px",
                                                        border: "1px solid rgba(139,92,246,0.4)",
                                                        background: canExecute
                                                            ? "linear-gradient(135deg, #7c3aed, #4f46e5)"
                                                            : "rgba(100,100,120,0.12)",
                                                        color: canExecute ? "#fff" : "#888",
                                                        display: "flex",
                                                        justifyContent: "center",
                                                        alignItems: "center",
                                                        gap: "8px",
                                                        fontWeight: 700,
                                                        fontSize: "12px",
                                                        cursor: canExecute ? "pointer" : "not-allowed",
                                                        opacity: canExecute ? 1 : 0.65,
                                                    }}
                                                >
                                                    {executing || (
                                                        task.execution_status === "Running" && !building
                                                    ) ? (
                                                        <>
                                                            <LoaderCircle
                                                                size={16}
                                                                className="ai-execution-spinner"
                                                            />
                                                            AI Executing...
                                                        </>
                                                    ) : task.execution_status === "Completed" ? (
                                                        <>
                                                            <CheckCircle2 size={16} />
                                                            Execution Complete
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Play size={16} />
                                                            {task.execution_status === "Failed"
                                                                ? "Retry AI Task"
                                                                : "Execute AI Task"}
                                                        </>
                                                    )}
                                                </button>

                                                {/* VIEW AI RESULT */}
                                                {task.execution_status === "Completed" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setResultTask(task)}
                                                        style={{
                                                            width: "100%",
                                                            marginTop: "8px",
                                                            padding: "10px",
                                                            borderRadius: "9px",
                                                            border: "1px solid rgba(34,197,94,0.3)",
                                                            background: "rgba(34,197,94,0.08)",
                                                            color: "#4ade80",
                                                            display: "flex",
                                                            justifyContent: "center",
                                                            alignItems: "center",
                                                            gap: "8px",
                                                            cursor: "pointer",
                                                            fontWeight: 600,
                                                        }}
                                                    >
                                                        <Eye size={16} />
                                                        View AI Result
                                                    </button>
                                                )}

                                                {/* FAILED ERROR */}
                                                {task.execution_status === "Failed" &&
                                                    task.execution_error && (
                                                        <div
                                                            style={{
                                                                marginTop: "10px",
                                                                padding: "10px",
                                                                borderRadius: "9px",
                                                                background: "rgba(239,68,68,0.08)",
                                                                color: "#f87171",
                                                                fontSize: "12px",
                                                                lineHeight: 1.5,
                                                                overflowWrap: "anywhere",
                                                            }}
                                                        >
                                                            <strong>Execution Error:</strong>
                                                            <p>{task.execution_error}</p>
                                                        </div>
                                                    )}
                                            </article>
                                        );
                                    })}

                                    {columnTasks.length === 0 && (
                                        <div className="kanban-empty-column">
                                            <Circle size={22} />
                                            <p>No tasks here</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* CREATE TASK MODAL */}
            {showModal && (
                <div
                    className="kanban-modal-overlay"
                    onClick={() => {
                        if (!saving) setShowModal(false);
                    }}
                >
                    <div
                        className="kanban-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="kanban-modal-header">
                            <div>
                                <span>PROJECT TASK</span>
                                <h2>Create New Task</h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateTask}>
                            <label>Task Title</label>

                            <input
                                type="text"
                                placeholder="Enter task title"
                                value={form.title}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        title: event.target.value,
                                    })
                                }
                                required
                            />

                            <label>Description</label>

                            <textarea
                                placeholder="Describe the task..."
                                value={form.description}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        description: event.target.value,
                                    })
                                }
                            />

                            <label>Priority</label>

                            <select
                                value={form.priority}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        priority: event.target.value,
                                    })
                                }
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>

                            {/* AGENT DROPDOWN */}
                            <label>Assign AI Agent</label>

                            <select
                                value={form.assigned_agent_id}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        assigned_agent_id: event.target.value,
                                    })
                                }
                                disabled={loadingAgents}
                            >
                                <option value="">
                                    {loadingAgents
                                        ? "Loading agents..."
                                        : "No Agent - Unassigned"}
                                </option>

                                {projectAgents.map((agentItem) => (
                                    <option
                                        key={agentItem.id}
                                        value={agentItem.id}
                                        disabled={!isAgentRunning(agentItem)}
                                    >
                                        {agentItem.name}
                                        {" - "}
                                        {agentItem.status}
                                    </option>
                                ))}
                            </select>

                            {!loadingAgents && projectAgents.length === 0 && (
                                <small className="task-agent-hint">
                                    No agents assigned to this project.
                                    Assign an agent using the Agent Panel above.
                                </small>
                            )}

                            <label>Due Date</label>

                            <input
                                type="date"
                                value={form.due_date}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        due_date: event.target.value,
                                    })
                                }
                            />

                            <div className="kanban-modal-actions">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                >
                                    <Plus size={17} />
                                    {saving ? "Creating..." : "Create Task"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* AI RESULT VIEWER */}
            {resultTask && (
                <div
                    onClick={() => setResultTask(null)}
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9999,
                        background: "rgba(0,0,0,0.8)",
                        backdropFilter: "blur(8px)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        padding: "20px",
                    }}
                >
                    <div
                        onClick={(event) => event.stopPropagation()}
                        style={{
                            width: "100%",
                            maxWidth: "850px",
                            maxHeight: "85vh",
                            overflowY: "auto",
                            background: "#151321",
                            border: "1px solid rgba(139,92,246,0.35)",
                            borderRadius: "18px",
                            padding: "24px",
                            color: "#fff",
                            boxShadow: "0 25px 80px rgba(0,0,0,0.5)",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "15px",
                                marginBottom: "20px",
                            }}
                        >
                            <div>
                                <span
                                    style={{
                                        color: "#a78bfa",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        letterSpacing: "2px",
                                    }}
                                >
                                    NEXORA AI RESULT
                                </span>

                                <h2
                                    style={{
                                        marginTop: "8px",
                                        fontSize: "22px",
                                    }}
                                >
                                    {resultTask.title}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setResultTask(null)}
                                style={{
                                    border: "none",
                                    background: "rgba(255,255,255,0.08)",
                                    color: "#fff",
                                    borderRadius: "9px",
                                    padding: "9px",
                                    cursor: "pointer",
                                }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                color: "#4ade80",
                                fontSize: "13px",
                                marginBottom: "18px",
                            }}
                        >
                            <CheckCircle2 size={17} />
                            AI Task Successfully Completed
                        </div>

                        <div
                            style={{
                                padding: "18px",
                                background: "rgba(255,255,255,0.04)",
                                border: "1px solid rgba(255,255,255,0.08)",
                                borderRadius: "12px",
                                lineHeight: 1.8,
                                fontSize: "14px",
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                                color: "#e5e7eb",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    color: "#a78bfa",
                                    marginBottom: "14px",
                                    fontWeight: 700,
                                }}
                            >
                                <FileText size={17} />
                                Generated Result
                            </div>

                            {resultTask.result || "No result available."}
                        </div>

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                marginTop: "20px",
                            }}
                        >
                            <button
                                onClick={() => setResultTask(null)}
                                style={{
                                    padding: "10px 22px",
                                    border: "none",
                                    borderRadius: "9px",
                                    background: "#7c3aed",
                                    color: "#fff",
                                    cursor: "pointer",
                                    fontWeight: 600,
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SPINNER ANIMATION */}
            <style>
                {`
                    .ai-execution-spinner {
                        animation: nexora-spin 1s linear infinite;
                    }

                    @keyframes nexora-spin {
                        from {
                            transform: rotate(0deg);
                        }
                        to {
                            transform: rotate(360deg);
                        }
                    }
                `}
            </style>

        </section>
    );
}

export default ProjectKanban;
