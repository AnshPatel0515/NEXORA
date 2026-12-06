const STORAGE_KEY = "nexora-activity-logs";

// Get all activity logs
export function getActivities() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.error("Unable to load activity logs:", error);
        return [];
    }
}

// Add new activity
export function addActivity({
    title,
    description,
    category = "System",
    status = "Success",
}) {
    const activities = getActivities();

    const newActivity = {
        id: crypto.randomUUID(),
        title,
        description,
        category,
        status,
        timestamp: new Date().toISOString(),
    };

    const updatedActivities = [
        newActivity,
        ...activities,
    ];

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedActivities)
    );

    window.dispatchEvent(
        new CustomEvent("nexora-activity-added", {
            detail: newActivity,
        })
    );

    return newActivity;
}

// Delete one activity
export function deleteActivity(id) {
    const activities = getActivities();

    const updatedActivities = activities.filter(
        (activity) => activity.id !== id
    );

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedActivities)
    );
}

// Clear all activities
export function clearActivities() {
    localStorage.removeItem(STORAGE_KEY);
}