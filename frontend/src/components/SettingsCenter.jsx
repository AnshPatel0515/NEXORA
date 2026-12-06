import { useState } from "react";
import {
    Settings,
    User,
    Cpu,
    ShieldCheck,
    Bell,
    Save,
    Globe,
    Moon,
    Sun,
    Monitor,
    Check,
} from "lucide-react";

import { addNotification } from "../Services/notificationService";
import { addActivity } from "../Services/activityService";

import "./SettingsCenter.css";

const defaultSettings = {
    platformName: "NEXORA",
    ownerName: "Owner",
    email: "owner@nexora.local",
    model: "Qwen2.5:3B",
    language: "English",
    timezone: "Asia/Kolkata",
    notifications: true,
    securityAlerts: true,
};

function SettingsCenter({ theme, onThemeChange }) {
    const [activeSection, setActiveSection] = useState("General");

    const [settings, setSettings] = useState(() => {
        try {
            const saved = localStorage.getItem("nexora-settings");

            return saved
                ? { ...defaultSettings, ...JSON.parse(saved) }
                : defaultSettings;
        } catch {
            return defaultSettings;
        }
    });

    const [saved, setSaved] = useState(false);

    const updateSetting = (name, value) => {
        setSettings((current) => ({
            ...current,
            [name]: value,
        }));

        setSaved(false);
    };

    // Save settings + Notification + Activity Log
    const saveSettings = () => {
        let previousSettings = defaultSettings;

        try {
            const storedSettings = localStorage.getItem("nexora-settings");

            if (storedSettings) {
                previousSettings = {
                    ...defaultSettings,
                    ...JSON.parse(storedSettings),
                };
            }
        } catch (error) {
            console.error("Unable to read previous settings:", error);
        }

        const changedKeys = Object.keys(settings).filter(
            (key) => settings[key] !== previousSettings[key]
        );

        localStorage.setItem(
            "nexora-settings",
            JSON.stringify(settings)
        );

        if (changedKeys.length > 0) {
            const securityChanged = changedKeys.includes("securityAlerts");

            // Notification
            if (securityChanged) {
                addNotification({
                    title: "Security Settings Changed",
                    message: `Security alerts have been ${settings.securityAlerts ? "enabled" : "disabled"
                        }.`,
                    category: "Security",
                    icon: "security",
                });
            } else {
                addNotification({
                    title: "Admin Action",
                    message: "Platform settings have been updated successfully.",
                    category: "System",
                    icon: "system",
                });
            }

            // Activity Audit Log
            addActivity({
                title: securityChanged
                    ? "Security Settings Changed"
                    : "Platform Settings Updated",

                description: securityChanged
                    ? `Owner ${settings.securityAlerts ? "enabled" : "disabled"
                    } security alerts.`
                    : `Owner updated: ${changedKeys.join(", ")}.`,

                category: securityChanged ? "Security" : "Settings",

                status: "Success",
            });
        }

        setSaved(true);
    };

    const sections = [
        { name: "General", icon: Settings },
        { name: "Profile", icon: User },
        { name: "Appearance", icon: Sun },
        { name: "AI Models", icon: Cpu },
        { name: "Security", icon: ShieldCheck },
        { name: "Notifications", icon: Bell },
    ];

    return (
        <section className="settings-page">

            <div className="settings-heading">
                <div>
                    <div className="settings-eyebrow">
                        <Settings size={15} />
                        PLATFORM CONFIGURATION
                    </div>

                    <h1>Settings & Configuration</h1>
                    <p>Manage your NEXORA platform preferences.</p>
                </div>

                <button
                    className="settings-save-btn"
                    onClick={saveSettings}
                >
                    <Save size={17} />
                    Save Changes
                </button>
            </div>

            {saved && (
                <div className="settings-success">
                    <Check size={17} />
                    Changes saved successfully!
                </div>
            )}

            <div className="settings-layout">

                <div className="settings-navigation">
                    <span className="settings-nav-label">
                        CONFIGURATION
                    </span>

                    {sections.map((section) => {
                        const Icon = section.icon;

                        return (
                            <button
                                key={section.name}
                                className={
                                    activeSection === section.name
                                        ? "settings-nav-item selected"
                                        : "settings-nav-item"
                                }
                                onClick={() => setActiveSection(section.name)}
                            >
                                <Icon size={18} />
                                {section.name}
                            </button>
                        );
                    })}
                </div>

                <div className="settings-content">

                    {/* GENERAL SETTINGS */}
                    {activeSection === "General" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <Globe size={20} />
                                <div>
                                    <h2>General Settings</h2>
                                    <p>Configure platform information.</p>
                                </div>
                            </div>

                            <div className="settings-field">
                                <label>Platform Name</label>
                                <input
                                    value={settings.platformName}
                                    onChange={(e) =>
                                        updateSetting("platformName", e.target.value)
                                    }
                                />
                            </div>

                            <div className="settings-field">
                                <label>Default Language</label>
                                <select
                                    value={settings.language}
                                    onChange={(e) =>
                                        updateSetting("language", e.target.value)
                                    }
                                >
                                    <option>English</option>
                                    <option>Gujarati</option>
                                    <option>Hindi</option>
                                </select>
                            </div>

                            <div className="settings-field">
                                <label>Timezone</label>
                                <select
                                    value={settings.timezone}
                                    onChange={(e) =>
                                        updateSetting("timezone", e.target.value)
                                    }
                                >
                                    <option value="Asia/Kolkata">
                                        Asia/Kolkata (IST)
                                    </option>
                                    <option value="UTC">UTC</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {/* PROFILE SETTINGS */}
                    {activeSection === "Profile" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <User size={20} />
                                <div>
                                    <h2>Owner Profile</h2>
                                    <p>Manage administrator information.</p>
                                </div>
                            </div>

                            <div className="settings-field">
                                <label>Owner Name</label>
                                <input
                                    value={settings.ownerName}
                                    onChange={(e) =>
                                        updateSetting("ownerName", e.target.value)
                                    }
                                />
                            </div>

                            <div className="settings-field">
                                <label>Email Address</label>
                                <input
                                    type="email"
                                    value={settings.email}
                                    onChange={(e) =>
                                        updateSetting("email", e.target.value)
                                    }
                                />
                            </div>
                        </div>
                    )}

                    {/* APPEARANCE SETTINGS */}
                    {activeSection === "Appearance" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <Sun size={20} />
                                <div>
                                    <h2>Appearance</h2>
                                    <p>Customize your NEXORA visual experience.</p>
                                </div>
                            </div>

                            <h3 className="appearance-title">
                                Theme Preference
                            </h3>

                            <div className="theme-options">

                                <button
                                    className={`theme-option ${theme === "dark" ? "theme-selected" : ""
                                        }`}
                                    onClick={() => onThemeChange("dark")}
                                >
                                    <div className="theme-preview dark-preview">
                                        <Moon size={27} />
                                        <span>Dark</span>
                                    </div>

                                    <div className="theme-option-label">
                                        <span>Dark Mode</span>
                                        {theme === "dark" && <Check size={17} />}
                                    </div>
                                </button>

                                <button
                                    className={`theme-option ${theme === "light" ? "theme-selected" : ""
                                        }`}
                                    onClick={() => onThemeChange("light")}
                                >
                                    <div className="theme-preview light-preview">
                                        <Sun size={27} />
                                        <span>Light</span>
                                    </div>

                                    <div className="theme-option-label">
                                        <span>Light Mode</span>
                                        {theme === "light" && <Check size={17} />}
                                    </div>
                                </button>

                            </div>

                            <div className="profile-notice">
                                <Monitor size={18} />
                                Theme preference applies to the entire NEXORA
                                interface and is saved automatically.
                            </div>
                        </div>
                    )}

                    {/* AI MODELS */}
                    {activeSection === "AI Models" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <Cpu size={20} />
                                <div>
                                    <h2>AI Model Configuration</h2>
                                    <p>Choose your default AI model.</p>
                                </div>
                            </div>

                            <div className="settings-field">
                                <label>Default AI Model</label>
                                <select
                                    value={settings.model}
                                    onChange={(e) =>
                                        updateSetting("model", e.target.value)
                                    }
                                >
                                    <option value="Qwen2.5:3B">Qwen2.5:3B</option>
                                    <option value="Llama3.2">Llama3.2</option>
                                    <option value="Mistral">Mistral</option>
                                </select>
                            </div>
                        </div>
                    )}

                    {/* SECURITY */}
                    {activeSection === "Security" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <ShieldCheck size={20} />
                                <div>
                                    <h2>Security & Privacy</h2>
                                    <p>Platform security information.</p>
                                </div>
                            </div>

                            <div className="security-information">
                                <ShieldCheck size={20} />
                                <div>
                                    <h3>Authentication</h3>
                                    <p>
                                        Backend authentication is not implemented yet.
                                    </p>
                                </div>
                            </div>

                            <div className="security-information">
                                <ShieldCheck size={20} />
                                <div>
                                    <h3>Session Management</h3>
                                    <p>
                                        Session monitoring will be implemented in backend.
                                    </p>
                                </div>
                            </div>

                            <div className="security-information">
                                <ShieldCheck size={20} />
                                <div>
                                    <h3>Audit Logs</h3>
                                    <p>
                                        Administrator activity logging is planned.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* NOTIFICATION PREFERENCES */}
                    {activeSection === "Notifications" && (
                        <div className="settings-panel">
                            <div className="settings-panel-heading">
                                <Bell size={20} />
                                <div>
                                    <h2>Notification Preferences</h2>
                                    <p>Manage notification preferences.</p>
                                </div>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <h3>Platform Notifications</h3>
                                    <p>Enable general notifications.</p>
                                </div>

                                <button
                                    className={`settings-switch ${settings.notifications ? "on" : ""
                                        }`}
                                    onClick={() =>
                                        updateSetting(
                                            "notifications",
                                            !settings.notifications
                                        )
                                    }
                                >
                                    <span />
                                </button>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <h3>Security Alerts</h3>
                                    <p>Enable security alert preferences.</p>
                                </div>

                                <button
                                    className={`settings-switch ${settings.securityAlerts ? "on" : ""
                                        }`}
                                    onClick={() =>
                                        updateSetting(
                                            "securityAlerts",
                                            !settings.securityAlerts
                                        )
                                    }
                                >
                                    <span />
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>

            <div className="settings-demo-notice">
                Demo Mode: Settings are saved in browser localStorage.
                Backend synchronization is not implemented yet.
            </div>

        </section>
    );
}

export default SettingsCenter;