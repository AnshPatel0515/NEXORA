import { useState } from "react";

import {
    Search,
    Plus,
    Globe,
    FileText,
    Code,
    Database,
    Brain,
    Server,
    Activity,
    Power,
    Wrench,
    X,
    Plug,
} from "lucide-react";

import { addNotification } from "../Services/notificationService";
import { addActivity } from "../Services/activityService";

import "./ToolsCenter.css";

const initialTools = [
    {
        id: 1,
        name: "Web Search",
        description: "Search the internet and retrieve relevant information.",
        category: "Research",
        icon: Globe,
        connected: true,
    },
    {
        id: 2,
        name: "File Reader",
        description: "Read and analyze documents and uploaded files.",
        category: "Productivity",
        icon: FileText,
        connected: true,
    },
    {
        id: 3,
        name: "Code Execution",
        description: "Execute code in a controlled environment.",
        category: "Development",
        icon: Code,
        connected: false,
    },
    {
        id: 4,
        name: "Database Connector",
        description: "Connect agents with supported databases.",
        category: "Database",
        icon: Database,
        connected: false,
    },
    {
        id: 5,
        name: "Memory Search",
        description: "Retrieve relevant information from agent memory.",
        category: "AI Infrastructure",
        icon: Brain,
        connected: true,
    },
];

function ToolsCenter() {
    const [tools, setTools] = useState(initialTools);
    const [search, setSearch] = useState("");
    const [showModal, setShowModal] = useState(false);

    const [toolName, setToolName] = useState("");
    const [toolDescription, setToolDescription] = useState("");

    const [servers, setServers] = useState([
        {
            id: 1,
            name: "NEXORA Local MCP",
            address: "localhost:8001",
            status: "Offline",
        },
    ]);

    const connectedTools = tools.filter(
        (tool) => tool.connected
    ).length;

    // TOOL ENABLE / DISABLE
    const toggleTool = (id) => {
        const selectedTool = tools.find(
            (tool) => tool.id === id
        );

        if (!selectedTool) return;

        const newStatus = !selectedTool.connected;

        setTools((current) =>
            current.map((tool) =>
                tool.id === id
                    ? { ...tool, connected: newStatus }
                    : tool
            )
        );

        const title = newStatus
            ? "Tool Connected"
            : "Tool Disconnected";

        const description = `${selectedTool.name} has been ${newStatus ? "enabled" : "disabled"
            }.`;

        // NOTIFICATION
        addNotification({
            title,
            message: description,
            category: "Tools",
            icon: "tool",
        });

        // ACTIVITY LOG
        addActivity({
            title,
            description: `Owner ${newStatus ? "connected" : "disconnected"} the tool "${selectedTool.name}".`,
            category: "Tools",
            status: "Success",
        });
    };

    // ADD CUSTOM TOOL
    const addTool = (event) => {
        event.preventDefault();

        const newTool = {
            id: Date.now(),
            name: toolName.trim(),
            description: toolDescription.trim(),
            category: "Custom",
            icon: Wrench,
            connected: false,
        };

        if (!newTool.name || !newTool.description) return;

        setTools((current) => [...current, newTool]);

        // NOTIFICATION
        addNotification({
            title: "New Tool Created",
            message: `${newTool.name} has been added to NEXORA Tools.`,
            category: "Tools",
            icon: "tool",
        });

        // ACTIVITY LOG
        addActivity({
            title: "New Tool Created",
            description: `Owner added custom tool "${newTool.name}".`,
            category: "Tools",
            status: "Success",
        });

        setToolName("");
        setToolDescription("");
        setShowModal(false);
    };

    // MCP CONNECT / DISCONNECT
    const toggleServer = (id) => {
        const selectedServer = servers.find(
            (server) => server.id === id
        );

        if (!selectedServer) return;

        const newStatus =
            selectedServer.status === "Online"
                ? "Offline"
                : "Online";

        setServers((current) =>
            current.map((server) =>
                server.id === id
                    ? { ...server, status: newStatus }
                    : server
            )
        );

        const connected = newStatus === "Online";

        const title = connected
            ? "MCP Server Connected"
            : "MCP Server Disconnected";

        const description = `${selectedServer.name} is now ${newStatus}.`;

        // NOTIFICATION
        addNotification({
            title,
            message: description,
            category: "Tools",
            icon: "tool",
        });

        // ACTIVITY LOG
        addActivity({
            title,
            description: `Owner ${connected ? "connected" : "disconnected"} MCP server "${selectedServer.name}" (${selectedServer.address}).`,
            category: "Tools",
            status: "Success",
        });
    };

    // SEARCH TOOLS
    const filteredTools = tools.filter((tool) =>
        tool.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <section className="tools-page">

            {/* HEADER */}
            <div className="tools-header">

                <div>
                    <div className="tools-eyebrow">
                        <Wrench size={15} />
                        AGENT TOOL INFRASTRUCTURE
                    </div>

                    <h1>Tools & MCP Center</h1>

                    <p>
                        Connect tools and external capabilities to your AI agents.
                    </p>
                </div>

                <button
                    className="add-tool-btn"
                    onClick={() => setShowModal(true)}
                >
                    <Plus size={18} />
                    Add Custom Tool
                </button>

            </div>

            {/* STATISTICS */}
            <div className="tools-stats">

                <div className="tools-stat-card">
                    <Wrench size={21} />

                    <div>
                        <span>Total Tools</span>
                        <h2>{tools.length}</h2>
                    </div>
                </div>

                <div className="tools-stat-card">
                    <Plug size={21} />

                    <div>
                        <span>Connected Tools</span>
                        <h2>{connectedTools}</h2>
                    </div>
                </div>

                <div className="tools-stat-card">
                    <Server size={21} />

                    <div>
                        <span>MCP Servers</span>
                        <h2>{servers.length}</h2>
                    </div>
                </div>

                <div className="tools-stat-card">
                    <Activity size={21} />

                    <div>
                        <span>Available Tools</span>
                        <h2>{tools.length - connectedTools}</h2>
                    </div>
                </div>

            </div>

            {/* TOOLS SECTION */}
            <div className="tools-section-header">

                <div>
                    <h2>Available Tools</h2>
                    <p>Manage capabilities available to your AI agents.</p>
                </div>

                <div className="tools-search">
                    <Search size={17} />

                    <input
                        placeholder="Search tools..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

            </div>

            {/* TOOLS GRID */}
            <div className="tools-grid">

                {filteredTools.map((tool) => {
                    const Icon = tool.icon;

                    return (
                        <div className="tool-card" key={tool.id}>

                            <div className="tool-card-top">

                                <div className="tool-icon">
                                    <Icon size={23} />
                                </div>

                                <span
                                    className={
                                        tool.connected
                                            ? "tool-badge connected"
                                            : "tool-badge disconnected"
                                    }
                                >
                                    {tool.connected ? "Connected" : "Disabled"}
                                </span>

                            </div>

                            <span className="tool-category">
                                {tool.category}
                            </span>

                            <h3>{tool.name}</h3>

                            <p>{tool.description}</p>

                            <button
                                className={
                                    tool.connected
                                        ? "tool-toggle enabled"
                                        : "tool-toggle disabled"
                                }
                                onClick={() => toggleTool(tool.id)}
                            >
                                <Power size={15} />

                                {tool.connected
                                    ? "Disable Tool"
                                    : "Enable Tool"}
                            </button>

                        </div>
                    );
                })}

                {filteredTools.length === 0 && (
                    <div className="tools-empty">
                        No tools found.
                    </div>
                )}

            </div>

            {/* MCP SERVERS */}
            <div className="mcp-section">

                <div className="mcp-heading">

                    <div>
                        <div className="tools-eyebrow">
                            <Server size={15} />
                            MODEL CONTEXT PROTOCOL
                        </div>

                        <h2>MCP Server Management</h2>

                        <p>
                            Manage external MCP server connections.
                        </p>
                    </div>

                </div>

                {servers.map((server) => (

                    <div className="mcp-server-card" key={server.id}>

                        <div className="mcp-server-icon">
                            <Server size={22} />
                        </div>

                        <div className="mcp-server-info">
                            <h3>{server.name}</h3>
                            <span>{server.address}</span>
                        </div>

                        <span
                            className={`mcp-status ${server.status === "Online"
                                    ? "online"
                                    : "offline"
                                }`}
                        >
                            {server.status}
                        </span>

                        <button
                            className="mcp-connect-btn"
                            onClick={() => toggleServer(server.id)}
                        >
                            {server.status === "Online"
                                ? "Disconnect"
                                : "Connect"}
                        </button>

                    </div>

                ))}

                <div className="mcp-notice">
                    <Activity size={16} />

                    Demo Mode: MCP server status is simulated. No real server
                    connection has been established.
                </div>

            </div>

            {/* ADD CUSTOM TOOL MODAL */}
            {showModal && (

                <div
                    className="tool-modal-overlay"
                    onClick={() => setShowModal(false)}
                >

                    <div
                        className="tool-modal"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div className="tool-modal-header">

                            <div>
                                <h2>Add Custom Tool</h2>
                                <p>Register a custom tool for your agents.</p>
                            </div>

                            <button onClick={() => setShowModal(false)}>
                                <X size={20} />
                            </button>

                        </div>

                        <form onSubmit={addTool}>

                            <label>Tool Name</label>

                            <input
                                value={toolName}
                                onChange={(event) =>
                                    setToolName(event.target.value)
                                }
                                placeholder="Example: Weather API"
                                required
                            />

                            <label>Description</label>

                            <textarea
                                value={toolDescription}
                                onChange={(event) =>
                                    setToolDescription(event.target.value)
                                }
                                placeholder="Describe what this tool does..."
                                rows="4"
                                required
                            />

                            <div className="tool-modal-actions">

                                <button
                                    type="button"
                                    className="tool-cancel-btn"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="tool-submit-btn"
                                >
                                    <Plus size={16} />
                                    Add Tool
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </section>
    );
}

export default ToolsCenter;