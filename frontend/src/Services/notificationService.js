const STORAGE_KEY = "nexora-notifications";

// GET ALL NOTIFICATIONS
export function getNotifications() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error("Error loading notifications:", error);
        return [];
    }
}

// ADD NEW NOTIFICATION
export function addNotification({
    title,
    message,
    category = "System",
    icon = "system",
}) {
    const notifications = getNotifications();

    const newNotification = {
        id: crypto.randomUUID(),
        title,
        message,
        category,
        icon,
        time: new Date().toLocaleString(),
        read: false,
    };

    const updatedNotifications = [
        newNotification,
        ...notifications,
    ];

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedNotifications)
    );

    // Send real-time browser event
    window.dispatchEvent(
        new CustomEvent("nexora-notification-added", {
            detail: newNotification,
        })
    );

    return newNotification;
}