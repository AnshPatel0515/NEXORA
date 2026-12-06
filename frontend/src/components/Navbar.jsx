
import {
    Search,
    Bell,
    Plus,
    UserCircle,
} from "lucide-react";

import "./Navbar.css";

function Navbar({ activeTab, onTabChange, onNotificationClick }) {
    const tabs = [
        "Dashboard",
        "Projects",
        "Agents",
        "Tools",
        "Settings",
    ];

    return (
        <nav className="nexora-navbar">

            <div className="navbar-left">
                <div className="navbar-tabs">
                    {tabs.map((tab) => (
                        <button
                            key={tab}
                            className={`navbar-tab ${
                                activeTab === tab ? "active" : ""
                            }`}
                            onClick={() => onTabChange(tab)}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            <div className="navbar-right">

                <button className="navbar-icon" title="Search">
                    <Search size={19} />
                </button>

                <button
                    className="navbar-icon notification-bell"
                    title="Notifications"
                    onClick={onNotificationClick}
                >
                    <Bell size={19} />
                    <span className="navbar-notification-dot"></span>
                </button>

                <button className="navbar-create">
                    <Plus size={19} />
                    <span>Create</span>
                </button>

                <button className="navbar-owner">
                    <UserCircle size={20} />
                    <span>Owner</span>
                </button>

            </div>

        </nav>
    );
}

export default Navbar;
