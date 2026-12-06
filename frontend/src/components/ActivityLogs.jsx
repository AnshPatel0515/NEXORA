import { useEffect, useState } from "react";
import {
    Activity,
    ShieldCheck,
    CheckCircle,
    Clock,
    Search,
    Trash2,
    RefreshCw,
    Bot,
    FolderKanban,
    Wrench,
    Settings,
    AlertCircle,
} from "lucide-react";

import {
    getActivities,
    deleteActivity,
    clearActivities,
} from "../Services/activityService";

import "./ActivityLogs.css";

function ActivityLogs() {
    const [activities, setActivities] = useState(getActivities);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");

    useEffect(() => {
        const handleNewActivity = (event) => {
            setActivities((previous) => [
                event.detail,
                ...previous,
            ]);
        };

        window.addEventListener(
            "nexora-activity-added",
            handleNewActivity
        );

        return () => {
            window.removeEventListener(
                "nexora-activity-added",
                handleNewActivity
            );
        };
    }, []);

    const filteredActivities = activities.filter((item) => {
        const matchesSearch =
            item.title.toLowerCase().includes(search.toLowerCase()) ||
            item.description.toLowerCase().includes(search.toLowerCase());

        const matchesFilter =
            filter === "All" || item.category === filter;

        return matchesSearch && matchesFilter;
    });

    const securityCount = activities.filter(
        (item) => item.category === "Security"
    ).length;

    const successCount = activities.filter(
        (item) => item.status === "Success"
    ).length;

    const handleDelete = (id) => {
        deleteActivity(id);

        setActivities((previous) =>
            previous.filter((item) => item.id !== id)
        );
    };

    const handleClearAll = () => {
        if (activities.length === 0) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete all activity logs?"
        );

        if (!confirmed) return;

        clearActivities();
        setActivities([]);
    };

    const getIcon = (category) => {
        switch (category) {
            case "Agents":
                return <Bot size={19} />;

            case "Projects":
                return <FolderKanban size={19} />;

            case "Tools":
                return <Wrench size={19} />;

            case "Security":
                return <ShieldCheck size={19} />;

            case "Settings":
                return <Settings size={19} />;

            default:
                return <Activity size={19} />;
        }
    };

    return (
        <section className="activity-page">

            {/* HEADER */}
            <div className="activity-heading">
                <div>
                    <span className="activity-eyebrow">
                        <Activity size={15} />
                        OWNER CONTROL CENTER
                    </span>

                    <h1>Activity & Audit Logs</h1>

                    <p>
                        Monitor activities performed across your NEXORA platform.
                    </p>
                </div>

                <button
                    className="activity-clear-btn"
                    onClick={handleClearAll}
                >
                    <Trash2 size={17} />
                    Clear Logs
                </button>
            </div>

            {/* STATISTICS */}
            <div className="activity-stats">

                <div className="activity-stat-card">
                    <div className="activity-stat-icon">
                        <Activity size={21} />
                    </div>

                    <div>
                        <span>Total Activities</span>
                        <h2>{activities.length}</h2>
                    </div>
                </div>

                <div className="activity-stat-card">
                    <div className="activity-stat-icon success">
                        <CheckCircle size={21} />
                    </div>

                    <div>
                        <span>Successful Activities</span>
                        <h2>{successCount}</h2>
                    </div>
                </div>

                <div className="activity-stat-card">
                    <div className="activity-stat-icon security">
                        <ShieldCheck size={21} />
                    </div>

                    <div>
                        <span>Security Activities</span>
                        <h2>{securityCount}</h2>
                    </div>
                </div>

                <div className="activity-stat-card">
                    <div className="activity-stat-icon recent">
                        <Clock size={21} />
                    </div>

                    <div>
                        <span>Recent Activities</span>
                        <h2>
                            {activities.filter((item) => {
                                const time =
                                    Date.now() -
                                    new Date(item.timestamp).getTime();

                                return time <= 86400000;
                            }).length}
                        </h2>
                    </div>
                </div>

            </div>

            {/* ACTIVITY TABLE */}
            <div className="activity-panel">

                <div className="activity-panel-header">
                    <div>
                        <h2>Platform Activity</h2>
                        <p>Track and review platform events.</p>
                    </div>

                    <button
                        className="activity-refresh-btn"
                        onClick={() => setActivities(getActivities())}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                {/* SEARCH */}
                <div className="activity-toolbar">

                    <div className="activity-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search activities..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="activity-filter"
                    >
                        <option value="All">All Categories</option>
                        <option value="Agents">Agents</option>
                        <option value="Projects">Projects</option>
                        <option value="Tools">Tools</option>
                        <option value="Security">Security</option>
                        <option value="Settings">Settings</option>
                        <option value="System">System</option>
                    </select>

                </div>

                {/* LIST */}
                <div className="activity-list">

                    {filteredActivities.length === 0 ? (

                        <div className="activity-empty">
                            <AlertCircle size={38} />
                            <h3>No Activities Found</h3>
                            <p>
                                Activities will appear here when platform actions
                                are recorded.
                            </p>
                        </div>

                    ) : (

                        filteredActivities.map((item) => (

                            <div className="activity-row" key={item.id}>

                                <div className={`activity-row-icon ${item.category.toLowerCase()}`}>
                                    {getIcon(item.category)}
                                </div>

                                <div className="activity-row-content">

                                    <h3>{item.title}</h3>

                                    <p>{item.description}</p>

                                    <div className="activity-meta">
                                        <span>{item.category}</span>

                                        <span>
                                            {new Date(item.timestamp).toLocaleString()}
                                        </span>
                                    </div>

                                </div>

                                <div className="activity-row-right">

                                    <span className={`activity-status ${item.status.toLowerCase()}`}>
                                        {item.status}
                                    </span>

                                    <button
                                        onClick={() => handleDelete(item.id)}
                                        title="Delete activity"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                </div>

                            </div>

                        ))

                    )}

                </div>

                <div className="activity-footer">
                    Showing {filteredActivities.length} of {activities.length} activities
                </div>

            </div>

        </section>
    );
}

export default ActivityLogs;