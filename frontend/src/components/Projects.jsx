import { useState, useEffect } from "react";

import {
    getProjects,
    createProject as createProjectAPI,
    updateProject as updateProjectAPI,
    deleteProject as deleteProjectAPI,
} from "../Services/projectService";

import {
    FolderKanban,
    Plus,
    Search,
    Trash2,
    X,
    Calendar,
    Activity,
    CheckCircle2,
    Clock,
    Pencil,
    ArrowRight,
    LayoutDashboard,
} from "lucide-react";

import { addNotification } from "../Services/notificationService";
import { addActivity } from "../Services/activityService";

import ProjectKanban from "./ProjectKanban";

import "./Projects.css";

function Projects({ onProjectChange }) {

    const [projects, setProjects] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [error, setError] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingProjectId, setEditingProjectId] = useState(null);

    // SELECTED PROJECT FOR KANBAN WORKSPACE
    const [selectedProject, setSelectedProject] = useState(null);

    const [form, setForm] = useState({
        name: "",
        description: "",
        category: "AI Development",
        status: "Planning",
        progress: 0,
        date: "",
    });

    // LOAD PROJECTS
    useEffect(() => {
        loadProjects();
    }, []);

    // GET PROJECTS FROM BACKEND
    const loadProjects = async () => {

        try {
            setLoading(true);
            setError("");

            const data = await getProjects();

            setProjects(
                data.map((project) => ({
                    ...project,
                    date: project.deadline || "",
                }))
            );

        } catch (error) {

            console.error("GET Projects Error:", error);

            setError(
                error.message || "Unable to load projects from server."
            );

        } finally {
            setLoading(false);
        }
    };

    // PROJECT STATISTICS
    const totalProjects = projects.length;

    const activeProjects = projects.filter(
        (project) => project.status === "In Progress"
    ).length;

    const completedProjects = projects.filter(
        (project) => project.status === "Completed"
    ).length;

    const planningProjects = projects.filter(
        (project) => project.status === "Planning"
    ).length;

    // SEARCH PROJECTS
    const filteredProjects = projects.filter((project) =>
        project.name.toLowerCase().includes(search.toLowerCase())
    );

    // OPEN PROJECT WORKSPACE
    const openProjectWorkspace = (project) => {
        setSelectedProject(project);
        setError("");
    };

    // CLOSE PROJECT WORKSPACE
    const closeProjectWorkspace = () => {
        setSelectedProject(null);
        loadProjects();
    };

    // FORM INPUT
    const handleChange = (event) => {

        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: name === "progress" ? Number(value) : value,
        }));

    };

    // RESET FORM
    const resetForm = () => {

        setForm({
            name: "",
            description: "",
            category: "AI Development",
            status: "Planning",
            progress: 0,
            date: "",
        });

        setEditingProjectId(null);
        setError("");

    };

    // OPEN CREATE MODAL
    const openCreateModal = () => {

        resetForm();
        setShowModal(true);

    };

    // OPEN EDIT MODAL
    const openEditModal = (project) => {

        setEditingProjectId(project.id);

        setForm({
            name: project.name,
            description: project.description || "",
            category: project.category,
            status: project.status,
            progress: project.progress,
            date: project.date || "",
        });

        setError("");
        setShowModal(true);

    };

    // CREATE PROJECT
    const handleCreateProject = async (event) => {

        event.preventDefault();

        try {

            setSaving(true);
            setError("");

            const createdProject = await createProjectAPI({

                name: form.name.trim(),
                description: form.description,
                category: form.category,
                status: "Planning",
                progress: 0,
                deadline: form.date || null,

            });

            setProjects((current) => [

                {
                    ...createdProject,
                    date: createdProject.deadline || "",
                },

                ...current,

            ]);

            addNotification({
                title: "Project Created",
                message: `${createdProject.name} has been successfully created.`,
                category: "Projects",
                icon: "project",
            });

            addActivity({
                title: "Project Created",
                description: `Owner created project "${createdProject.name}" in ${createdProject.category} category.`,
                category: "Projects",
                status: "Success",
            });

            resetForm();
            setShowModal(false);

            await onProjectChange?.();

        } catch (error) {

            console.error("POST Project Error:", error);

            setError(
                error.message || "Unable to create project. Please try again."
            );

        } finally {
            setSaving(false);
        }

    };

    // UPDATE PROJECT
    const handleUpdateProject = async (event) => {

        event.preventDefault();

        if (!editingProjectId) return;

        try {

            setSaving(true);
            setError("");

            const updatedProject = await updateProjectAPI(
                editingProjectId,
                {
                    name: form.name.trim(),
                    description: form.description,
                    category: form.category,
                    status: form.status,
                    progress: form.progress,
                    deadline: form.date || null,
                }
            );

            const formattedProject = {
                ...updatedProject,
                date: updatedProject.deadline || "",
            };

            setProjects((current) =>
                current.map((project) =>
                    project.id === editingProjectId
                        ? formattedProject
                        : project
                )
            );

            addNotification({
                title: "Project Updated",
                message: `${updatedProject.name} has been successfully updated.`,
                category: "Projects",
                icon: "project",
            });

            addActivity({
                title: "Project Updated",
                description: `Owner updated project "${updatedProject.name}".`,
                category: "Projects",
                status: "Success",
            });

            resetForm();
            setShowModal(false);

            await onProjectChange?.();

        } catch (error) {

            console.error("PUT Project Error:", error);

            setError(
                error.message || "Unable to update project. Please try again."
            );

        } finally {
            setSaving(false);
        }

    };

    // FORM SUBMIT
    const handleSubmit = (event) => {

        if (editingProjectId) {
            handleUpdateProject(event);
        } else {
            handleCreateProject(event);
        }

    };

    // DELETE PROJECT
    const deleteProject = async (id) => {

        const projectToDelete = projects.find(
            (project) => project.id === id
        );

        if (!projectToDelete) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${projectToDelete.name}"?`
        );

        if (!confirmed) return;

        try {

            setDeletingId(id);
            setError("");

            await deleteProjectAPI(id);

            setProjects((current) =>
                current.filter((project) => project.id !== id)
            );

            addNotification({
                title: "Project Deleted",
                message: `${projectToDelete.name} has been deleted.`,
                category: "Projects",
                icon: "project",
            });

            addActivity({
                title: "Project Deleted",
                description: `Owner deleted project "${projectToDelete.name}".`,
                category: "Projects",
                status: "Success",
            });

            await onProjectChange?.();

        } catch (error) {

            console.error("DELETE Project Error:", error);

            setError(
                error.message || "Unable to delete project. Please try again."
            );

        } finally {
            setDeletingId(null);
        }

    };

    // SHOW KANBAN WORKSPACE
    if (selectedProject) {

        return (
            <ProjectKanban
                project={selectedProject}
                onBack={closeProjectWorkspace}
            />
        );

    }

    return (

        <section className="projects-page">

            {/* HEADER */}

            <div className="projects-header">

                <div>

                    <div className="projects-eyebrow">
                        <FolderKanban size={15} />
                        PROJECT MANAGEMENT
                    </div>

                    <h1>Projects Workspace</h1>

                    <p>
                        Organize, track and manage your AI development projects.
                    </p>

                </div>

                <button
                    className="project-create-btn"
                    onClick={openCreateModal}
                >
                    <Plus size={18} />
                    Create Project
                </button>

            </div>

            {/* PROJECT STATISTICS */}

            <div className="project-stats">

                <div className="project-stat-card">

                    <div className="project-stat-icon">
                        <FolderKanban size={21} />
                    </div>

                    <div>
                        <span>Total Projects</span>
                        <h2>{totalProjects}</h2>
                    </div>

                </div>

                <div className="project-stat-card">

                    <div className="project-stat-icon active-project-icon">
                        <Activity size={21} />
                    </div>

                    <div>
                        <span>Active Projects</span>
                        <h2>{activeProjects}</h2>
                    </div>

                </div>

                <div className="project-stat-card">

                    <div className="project-stat-icon completed-project-icon">
                        <CheckCircle2 size={21} />
                    </div>

                    <div>
                        <span>Completed</span>
                        <h2>{completedProjects}</h2>
                    </div>

                </div>

                <div className="project-stat-card">

                    <div className="project-stat-icon planning-project-icon">
                        <Clock size={21} />
                    </div>

                    <div>
                        <span>Planning</span>
                        <h2>{planningProjects}</h2>
                    </div>

                </div>

            </div>

            {/* TOOLBAR */}

            <div className="projects-toolbar">

                <div>
                    <h2>All Projects</h2>
                    <p>Your development workspace</p>
                </div>

                <div className="projects-search">

                    <Search size={17} />

                    <input
                        type="text"
                        placeholder="Search projects..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                </div>

            </div>

            {/* ERROR */}

            {error && (
                <div className="projects-error">
                    {error}
                </div>
            )}

            {/* PROJECT GRID */}

            <div className="projects-grid">

                {loading && (
                    <p>Loading projects...</p>
                )}

                {!loading && filteredProjects.map((project) => (

                    <div className="project-card" key={project.id}>

                        <div className="project-card-top">

                            <div className="project-folder-icon">
                                <FolderKanban size={23} />
                            </div>

                            <div style={{ display: "flex", gap: "8px" }}>

                                <button
                                    className="project-delete-btn"
                                    onClick={() => openEditModal(project)}
                                    title="Edit Project"
                                    disabled={deletingId === project.id}
                                >
                                    <Pencil size={17} />
                                </button>

                                <button
                                    className="project-delete-btn"
                                    onClick={() => deleteProject(project.id)}
                                    title="Delete Project"
                                    disabled={deletingId === project.id}
                                >
                                    <Trash2 size={17} />
                                </button>

                            </div>

                        </div>

                        <div className="project-category">
                            {project.category}
                        </div>

                        <h3>{project.name}</h3>

                        <p className="project-description">
                            {project.description}
                        </p>

                        <div className="project-progress-heading">
                            <span>Progress</span>
                            <strong>{project.progress}%</strong>
                        </div>

                        <div className="project-progress-bar">

                            <div
                                className="project-progress-fill"
                                style={{
                                    width: `${project.progress}%`,
                                }}
                            />

                        </div>

                        <div className="project-card-footer">

                            <span
                                className={`project-status ${project.status === "Completed"
                                        ? "completed"
                                        : project.status === "In Progress"
                                            ? "in-progress"
                                            : "planning"
                                    }`}
                            >
                                {project.status}
                            </span>

                            <span className="project-date">
                                <Calendar size={13} />
                                {project.date || "No deadline"}
                            </span>

                        </div>

                        {/* OPEN WORKSPACE BUTTON */}

                        <button
                            className="project-open-workspace-btn"
                            onClick={() => openProjectWorkspace(project)}
                            disabled={deletingId === project.id}
                        >

                            <LayoutDashboard size={16} />

                            Open Workspace

                            <ArrowRight size={16} />

                        </button>

                        {deletingId === project.id && (
                            <p>Deleting project...</p>
                        )}

                    </div>

                ))}

                {!loading && filteredProjects.length === 0 && !error && (

                    <div className="projects-empty">

                        <FolderKanban size={35} />

                        <h3>No Projects Found</h3>

                        <p>
                            Try another search or create a new project.
                        </p>

                    </div>

                )}

            </div>

            {/* CREATE / EDIT MODAL */}

            {showModal && (

                <div
                    className="project-modal-overlay"
                    onClick={() => {

                        if (!saving) {
                            resetForm();
                            setShowModal(false);
                        }

                    }}
                >

                    <div
                        className="project-modal"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div className="project-modal-header">

                            <div>

                                <h2>
                                    {editingProjectId
                                        ? "Edit Project"
                                        : "Create New Project"}
                                </h2>

                                <p>
                                    {editingProjectId
                                        ? "Update your project details."
                                        : "Configure your development project."}
                                </p>

                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    resetForm();
                                    setShowModal(false);
                                }}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit}>

                            <label>Project Name</label>

                            <input
                                name="name"
                                placeholder="Enter project name"
                                value={form.name}
                                onChange={handleChange}
                                required
                            />

                            <label>Description</label>

                            <textarea
                                name="description"
                                placeholder="Describe your project..."
                                value={form.description}
                                onChange={handleChange}
                                required
                            />

                            <label>Category</label>

                            <select
                                name="category"
                                value={form.category}
                                onChange={handleChange}
                            >
                                <option>AI Development</option>
                                <option>Web Development</option>
                                <option>Machine Learning</option>
                                <option>IoT</option>
                                <option>Research</option>
                            </select>

                            {editingProjectId && (
                                <>

                                    <label>Status</label>

                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                    >
                                        <option>Planning</option>
                                        <option>In Progress</option>
                                        <option>Completed</option>
                                    </select>

                                    <label>Progress (%)</label>

                                    <input
                                        type="number"
                                        name="progress"
                                        min="0"
                                        max="100"
                                        value={form.progress}
                                        onChange={handleChange}
                                        required
                                    />

                                </>
                            )}

                            <label>Deadline</label>

                            <input
                                type="date"
                                name="date"
                                value={form.date}
                                onChange={handleChange}
                            />

                            <div className="project-modal-actions">

                                <button
                                    type="button"
                                    className="project-cancel-btn"
                                    onClick={() => {
                                        resetForm();
                                        setShowModal(false);
                                    }}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="project-submit-btn"
                                    disabled={saving}
                                >

                                    {editingProjectId
                                        ? <Pencil size={17} />
                                        : <Plus size={17} />}

                                    {saving
                                        ? "Saving..."
                                        : editingProjectId
                                            ? "Save Changes"
                                            : "Create Project"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* DATABASE STATUS */}

            <div className="projects-demo-notice">

                <Activity size={16} />

                Connected to NEXORA PostgreSQL Database

            </div>

        </section>

    );

}

export default Projects;