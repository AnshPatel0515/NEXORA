import { useState } from "react";

import {
    LayoutDashboard,
    FolderKanban,
    Bot,
    Workflow,
    Wrench,
    ShieldCheck,
    Brain,
    CreditCard,
    FlaskConical,
    BarChart3,
    Settings,
    MoreVertical,
    X,
    Zap,
    Activity,
} from "lucide-react";

import "./Sidebar.css";

const menuItems = [
    { name: "Dashboard", page: "Dashboard", icon: LayoutDashboard },
    { name: "Projects", page: "Projects", icon: FolderKanban },
    { name: "AI Agents", page: "Agents", icon: Bot },
    { name: "Workflows", page: "Workflows", icon: Workflow },
    { name: "Tools & MCP", page: "Tools", icon: Wrench },
    { name: "Identity", page: "Identity", icon: ShieldCheck },
    { name: "Memory", page: "Memory", icon: Brain },
    { name: "Payments", page: "Payments", icon: CreditCard },
    { name: "Sandbox", page: "Sandbox", icon: FlaskConical },
    { name: "Analytics", page: "Analytics", icon: BarChart3 },
    { name: "Activity Logs", page: "Activity Logs", icon: Activity },
];

function Sidebar({ activeTab, onTabChange }) {
    const [isOpen, setIsOpen] = useState(false);

    const handleNavigation = (page) => {
        onTabChange(page);
        setIsOpen(false);
    };

    return (
        <>
            <button
                className="sidebar-toggle"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle sidebar"
            >
                {isOpen ? <X size={22} /> : <MoreVertical size={22} />}
            </button>

            {isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <aside className={`nexora-sidebar ${isOpen ? "sidebar-open" : ""}`}>

                <div className="nexora-brand">

                    <div className="nexora-logo">
                        <Zap size={23} />
                    </div>

                    <div>
                        <h2>NEXORA</h2>
                        <span>AGENT INFRASTRUCTURE</span>
                    </div>

                    <button
                        className="sidebar-close"
                        onClick={() => setIsOpen(false)}
                    >
                        <X size={18} />
                    </button>

                </div>

                <div className="sidebar-section-label">
                    WORKSPACE
                </div>

                <nav className="nexora-menu">

                    {menuItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.name}
                                className={`nexora-menu-item ${activeTab === item.page ? "active" : ""
                                    }`}
                                onClick={() => handleNavigation(item.page)}
                            >
                                <Icon size={18} />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}

                </nav>

                <div className="sidebar-bottom">

                    <div className="sidebar-section-label">
                        SYSTEM
                    </div>

                    <button
                        className={`nexora-menu-item ${activeTab === "Settings" ? "active" : ""
                            }`}
                        onClick={() => handleNavigation("Settings")}
                    >
                        <Settings size={18} />
                        <span>Settings</span>
                    </button>

                    <div className="sidebar-ai-card">
                        <Zap size={18} />

                        <h4>NEXORA AI</h4>

                        <p>
                            Intelligence infrastructure for autonomous agents.
                        </p>

                        <span className="sidebar-version">
                            VERSION 1.0.0
                        </span>
                    </div>

                </div>

            </aside>
        </>
    );
}

export default Sidebar;