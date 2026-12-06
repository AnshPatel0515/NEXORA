import { useEffect, useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    Trash2,
    Bot,
    FolderKanban,
    Wrench,
    ShieldAlert,
    Info,
    X,
} from "lucide-react";

import "./NotificationCenter.css";

const initialNotifications = [
    {
        id: 1,
        title: "Agent Started",
        message: "My Personal Agent is now running.",
        category: "Agents",
        time: "2 minutes ago",
        read: false,
        icon: "agent",
    },
    {
        id: 2,
        title: "Project Created",
        message: "Your new AI project has been created.",
        category: "Projects",
        time: "15 minutes ago",
        read: false,
        icon: "project",
    },
    {
        id: 3,
        title: "Tool Disconnected",
        message: "NEXORA Local MCP server is currently offline.",
        category: "Tools",
        time: "1 hour ago",
        read: false,
        icon: "tool",
    },
    {
        id: 4,
        title: "Security Alert",
        message: "Review your account security settings.",
        category: "Security",
        time: "3 hours ago",
        read: true,
        icon: "security",
    },
    {
        id: 5,
        title: "Welcome to NEXORA",
        message: "Your AI infrastructure dashboard is ready.",
        category: "System",
        time: "Yesterday",
        read: true,
        icon: "system",
    },
];

function NotificationCenter({ onClose }) {
    const [notifications, setNotifications] = useState(() => {
        const saved = localStorage.getItem("nexora-notifications");

        return saved ? JSON.parse(saved) : initialNotifications;
    });

    const [activeFilter, setActiveFilter] = useState("All");

    useEffect(() => {
        localStorage.setItem(
            "nexora-notifications",
            JSON.stringify(notifications)
        );
    }, [notifications]);

    const unreadCount = notifications.filter(
        (notification) => !notification.read
    ).length;

    const filters = [
        "All",
        "Unread",
        "Agents",
        "Projects",
        "Tools",
        "Security",
        "System",
    ];

    const filteredNotifications = notifications.filter((notification) => {
        if (activeFilter === "All") return true;

        if (activeFilter === "Unread") {
            return !notification.read;
        }

        return notification.category === activeFilter;
    });

    const markAsRead = (id) => {
        setNotifications((previous) =>
            previous.map((notification) =>
                notification.id === id
                    ? { ...notification, read: true }
                    : notification
            )
        );
    };

    const markAllAsRead = () => {
        setNotifications((previous) =>
            previous.map((notification) => ({
                ...notification,
                read: true,
            }))
        );
    };

    const deleteNotification = (id) => {
        setNotifications((previous) =>
            previous.filter((notification) => notification.id !== id)
        );
    };

    const clearAll = () => {
        setNotifications([]);
    };

    const getIcon = (icon) => {
        const iconProps = { size: 19 };

        switch (icon) {
            case "agent":
                return <Bot {...iconProps} />;

            case "project":
                return <FolderKanban {...iconProps} />;

            case "tool":
                return <Wrench {...iconProps} />;

            case "security":
                return <ShieldAlert {...iconProps} />;

            default:
                return <Info {...iconProps} />;
        }
    };

    return (
        <div className="notification-overlay" onClick={onClose}>
            <section
                className="notification-panel"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="notification-header">
                    <div>
                        <div className="notification-heading">
                            <Bell size={21} />
                            <h2>Notifications</h2>
                        </div>

                        <p>
                            You have {unreadCount} unread notifications
                        </p>
                    </div>

                    <button
                        className="notification-close"
                        onClick={onClose}
                        aria-label="Close notifications"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="notification-actions">
                    <button onClick={markAllAsRead}>
                        <CheckCheck size={15} />
                        Mark all as read
                    </button>

                    <button onClick={clearAll}>
                        <Trash2 size={15} />
                        Clear all
                    </button>
                </div>

                <div className="notification-filters">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            className={
                                activeFilter === filter ? "active-filter" : ""
                            }
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter}
                        </button>
                    ))}
                </div>

                <div className="notification-list">
                    {filteredNotifications.length === 0 ? (
                        <div className="notification-empty">
                            <Bell size={35} />
                            <h3>No notifications</h3>
                            <p>You're all caught up!</p>
                        </div>
                    ) : (
                        filteredNotifications.map((notification) => (
                            <div
                                key={notification.id}
                                className={`notification-item ${!notification.read ? "unread" : ""
                                    }`}
                            >
                                <div className={`notification-icon ${notification.icon}`}>
                                    {getIcon(notification.icon)}
                                </div>

                                <div className="notification-content">
                                    <div className="notification-title-row">
                                        <h3>{notification.title}</h3>

                                        {!notification.read && (
                                            <span className="unread-dot"></span>
                                        )}
                                    </div>

                                    <p>{notification.message}</p>

                                    <span className="notification-time">
                                        {notification.time}
                                    </span>

                                    <div className="notification-item-actions">
                                        {!notification.read && (
                                            <button
                                                onClick={() => markAsRead(notification.id)}
                                            >
                                                <Check size={14} />
                                                Mark read
                                            </button>
                                        )}

                                        <button
                                            onClick={() =>
                                                deleteNotification(notification.id)
                                            }
                                        >
                                            <Trash2 size={14} />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="notification-footer">
                    NEXORA Notification Center
                    <span>Demo notifications</span>
                </div>
            </section>
        </div>
    );
}

export default NotificationCenter;