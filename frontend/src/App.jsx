import { useState, useEffect, useCallback } from "react";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import AgentCenter from "./components/AgentCenter";
import Projects from "./components/Projects";
import ToolsCenter from "./components/ToolsCenter";
import SettingsCenter from "./components/SettingsCenter";
import NotificationCenter from "./components/NotificationCenter";
import ActivityLogs from "./components/ActivityLogs";
import Auth from "./components/Auth/Auth";
import Workflows from "./components/Workflows";
import Memory from "./components/Memory";

import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [showNotifications, setShowNotifications] = useState(false);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [dashboardStats, setDashboardStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("nexora-theme") || "dark";
  });

  // VERIFY LOGIN SESSION
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("nexora-token");

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/v1/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const userData = await response.json();

        setUser(userData);

        localStorage.setItem(
          "nexora-user",
          JSON.stringify(userData)
        );

      } catch (error) {
        localStorage.removeItem("nexora-token");
        localStorage.removeItem("nexora-user");
        setUser(null);

      } finally {
        setAuthLoading(false);
      }
    };

    verifySession();
  }, []);

  // FETCH DASHBOARD STATISTICS
  const fetchDashboardStats = useCallback(async () => {
    if (!user) return;

    try {
      setStatsLoading(true);
      setStatsError("");

      const token = localStorage.getItem("nexora-token");

      const response = await fetch(
        `${API_URL}/api/v1/dashboard/stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (!response.ok) {
        throw new Error("Unable to load dashboard statistics");
      }

      const data = await response.json();

      setDashboardStats(data);

    } catch (error) {
      setStatsError(error.message);

    } finally {
      setStatsLoading(false);
    }
  }, [user]);

  // AUTOMATIC DASHBOARD FETCH
  useEffect(() => {
    if (user && activeTab === "Dashboard") {
      fetchDashboardStats();
    }
  }, [user, activeTab, fetchDashboardStats]);

  // LOGIN SUCCESS
  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setActiveTab("Dashboard");
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("nexora-token");
    localStorage.removeItem("nexora-user");

    setUser(null);
    setDashboardStats(null);
    setActiveTab("Dashboard");
    setShowNotifications(false);
  };

  // THEME CHANGE
  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("nexora-theme", newTheme);
  };

  // COMPLETION RATE
  const completionRate =
    dashboardStats?.total_projects > 0
      ? Math.round(
        (dashboardStats.completed_projects /
          dashboardStats.total_projects) * 100
      )
      : 0;

  // DASHBOARD PAGE
  const renderPage = () => {
    switch (activeTab) {

      case "Dashboard":
        return (
          <>
            <div className="dashboard-header">
              <div>

                <div className="dashboard-status">
                  <span className="status-indicator"></span>
                  NEXORA DASHBOARD
                </div>

                <h1>Dashboard Overview</h1>

                <p>
                  Welcome to NEXORA. Your AI infrastructure is ready.
                </p>

                <p>
                  Welcome, {user?.full_name}
                </p>

              </div>
            </div>

            <div className="dashboard-welcome">
              <div>

                <span className="welcome-label">
                  NEXORA INTELLIGENCE PLATFORM
                </span>

                <h2>Build. Deploy. Orchestrate.</h2>

                <p>
                  Your complete infrastructure for autonomous AI agents.
                </p>

              </div>
            </div>

            {statsLoading && (
              <p>Loading dashboard analytics...</p>
            )}

            {statsError && (
              <p style={{ color: "#ff6b6b" }}>
                {statsError}
              </p>
            )}

            {/* ANALYTICS CARDS */}

            <div className="dashboard-stats">

              <div className="stat-card">
                <span className="stat-label">
                  Total Projects
                </span>

                <h2 className="stat-value">
                  {dashboardStats?.total_projects ?? "--"}
                </h2>

                <span className="stat-change">
                  Registered projects
                </span>
              </div>

              <div className="stat-card">
                <span className="stat-label">
                  Active Projects
                </span>

                <h2 className="stat-value">
                  {dashboardStats?.active_projects ?? "--"}
                </h2>

                <span className="stat-change">
                  Projects in progress
                </span>
              </div>

              <div className="stat-card">
                <span className="stat-label">
                  Completed Projects
                </span>

                <h2 className="stat-value">
                  {dashboardStats?.completed_projects ?? "--"}
                </h2>

                <span className="stat-change">
                  Successfully completed
                </span>
              </div>

              <div className="stat-card">
                <span className="stat-label">
                  Planning Projects
                </span>

                <h2 className="stat-value">
                  {dashboardStats?.planning_projects ?? "--"}
                </h2>

                <span className="stat-change">
                  Projects in planning
                </span>
              </div>

              <div className="stat-card">
                <span className="stat-label">
                  Average Progress
                </span>

                <h2 className="stat-value">
                  {dashboardStats
                    ? `${dashboardStats.average_progress}%`
                    : "--"}
                </h2>

                <span className="stat-change">
                  Average project progress
                </span>
              </div>

            </div>

            {/* PROJECT ANALYTICS */}

            <div className="analytics-section">

              <h2 className="analytics-heading">
                Project Analytics
              </h2>

              <div className="analytics-card">

                <div className="analytics-top">

                  <span className="analytics-title">
                    Project Completion Rate
                  </span>

                  <span className="analytics-percentage">
                    {dashboardStats
                      ? `${completionRate}%`
                      : "--"}
                  </span>

                </div>

                <div className="progress-track">

                  <div
                    className="progress-fill"
                    style={{
                      width: `${completionRate}%`
                    }}
                  />

                </div>

                <p className="analytics-description">
                  Percentage of projects successfully completed.
                </p>

              </div>

              {/* MANUAL REFRESH */}

              <button
                onClick={fetchDashboardStats}
                disabled={statsLoading}
                style={{
                  marginTop: "18px",
                  padding: "10px 18px",
                  borderRadius: "9px",
                  border: "1px solid #6655ff",
                  background: "#17152d",
                  color: "white",
                  cursor: statsLoading ? "not-allowed" : "pointer"
                }}
              >
                {statsLoading ? "Refreshing..." : "Refresh Analytics"}
              </button>

            </div>
          </>
        );

      case "Projects":
        return (
          <Projects
            onProjectChange={fetchDashboardStats}
          />
        );

      case "Agents":
        return <AgentCenter />;

      case "Tools":
        return <ToolsCenter />;

      case "Memory":
        return <Memory />;

      case "Activity Logs":
        return <ActivityLogs />;

      case "Settings":
        return (
          <SettingsCenter
            theme={theme}
            onThemeChange={changeTheme}
          />
        );

      case "Workflows":
        return <Workflows />;

      case "Memory":
        return (
          <div>
            <h2>Memory</h2>
            <p>This module is coming soon.</p>
          </div>
        );

      default:
        return (
          <div>
            <h1>{activeTab}</h1>
            <p>This module is coming soon.</p>
          </div>
        );
    }
  };

  // LOADING SCREEN
  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#070b16",
          color: "white",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontSize: "18px"
        }}
      >
        Loading NEXORA...
      </div>
    );
  }

  // LOGIN / REGISTER
  if (!user) {
    return (
      <Auth onAuthSuccess={handleAuthSuccess} />
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="nexora-layout" data-theme={theme}>

      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="nexora-main">

        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onNotificationClick={() => setShowNotifications(true)}
        />

        <div className="nexora-content">

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "15px",
              marginBottom: "15px"
            }}
          >

            <span style={{ fontSize: "13px" }}>
              {user.full_name}
            </span>

            <button
              onClick={handleLogout}
              style={{
                padding: "9px 18px",
                borderRadius: "8px",
                border: "1px solid #6655ff",
                background: "#17152d",
                color: "white",
                cursor: "pointer"
              }}
            >
              Logout
            </button>

          </div>

          {renderPage()}

        </div>

      </main>

      {showNotifications && (
        <NotificationCenter
          onClose={() => setShowNotifications(false)}
        />
      )}

    </div>
  );
}

export default App;