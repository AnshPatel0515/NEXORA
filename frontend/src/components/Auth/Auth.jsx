import { useState } from "react";
import { ShieldCheck, Mail, Lock, User, ArrowRight } from "lucide-react";
import AuthAvatar from "./AuthAvatar";
import "./Auth.css";

const API_URL = "http://127.0.0.1:8000/api/v1/auth";

function Auth({ onAuthSuccess }) {
    const [isLogin, setIsLogin] = useState(true);

    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        password: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const endpoint = isLogin ? "/login" : "/register";

            const payload = isLogin
                ? {
                    email: formData.email,
                    password: formData.password
                }
                : formData;

            const response = await fetch(`${API_URL}${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Authentication failed");
            }

            if (isLogin) {
                localStorage.setItem("nexora-token", data.access_token);
                localStorage.setItem("nexora-user", JSON.stringify(data.user));

                onAuthSuccess(data.user);
            } else {
                setIsLogin(true);

                setFormData({
                    full_name: "",
                    email: formData.email,
                    password: ""
                });

                setError("Account created successfully. Please login.");
            }

        } catch (err) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">

            <div className="auth-background-glow"></div>

            <div className="auth-stage">

                <section className="auth-visual">

                    <div className="auth-visual-label">
                        <span className="auth-live-dot"></span>
                        NEXORA AI INTELLIGENCE
                    </div>

                    <AuthAvatar />

                    <div className="auth-ai-caption">
                        <span>YOUR AI COMPANION</span>
                        <h2>Intelligence Beyond Limits.</h2>
                        <p>
                            Connect. Create. Orchestrate.
                        </p>
                    </div>

                    <div className="auth-visual-footer">
                        <span>AI CORE ONLINE</span>
                        <span>● SECURE CONNECTION</span>
                    </div>

                </section>

                <div className="auth-card">

                    <div className="auth-logo">

                        <div className="auth-logo-icon">
                            <ShieldCheck size={30} />
                        </div>

                        <h1>NEXORA</h1>

                        <span>AI INFRASTRUCTURE PLATFORM</span>

                    </div>

                    <div className="auth-heading">

                        <h2>
                            {isLogin ? "Welcome Back" : "Create Account"}
                        </h2>

                        <p>
                            {isLogin
                                ? "Sign in to access your AI workspace."
                                : "Create your account and start building."
                            }
                        </p>

                    </div>

                    <form onSubmit={handleSubmit}>

                        {!isLogin && (
                            <div className="auth-input-group">

                                <label>Full Name</label>

                                <div className="auth-input-wrapper">
                                    <User size={18} />

                                    <input
                                        type="text"
                                        name="full_name"
                                        placeholder="Enter your full name"
                                        value={formData.full_name}
                                        onChange={handleChange}
                                        required
                                        minLength={2}
                                    />
                                </div>

                            </div>
                        )}

                        <div className="auth-input-group">

                            <label>Email Address</label>

                            <div className="auth-input-wrapper">
                                <Mail size={18} />

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                        </div>

                        <div className="auth-input-group">

                            <label>Password</label>

                            <div className="auth-input-wrapper">
                                <Lock size={18} />

                                <input
                                    type="password"
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    minLength={8}
                                />
                            </div>

                        </div>

                        {error && (
                            <div className="auth-message">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-submit-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Please wait..."
                                : isLogin
                                    ? "Sign In"
                                    : "Create Account"
                            }

                            {!loading && <ArrowRight size={18} />}
                        </button>

                    </form>

                    <div className="auth-switch">

                        {isLogin
                            ? "Don't have an account?"
                            : "Already have an account?"
                        }

                        <button
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                setError("");
                            }}
                        >
                            {isLogin ? "Create Account" : "Sign In"}
                        </button>

                    </div>

                    <div className="auth-footer">
                        SECURE ACCESS • POWERED BY NEXORA
                    </div>

                </div>

            </div>

        </div>
    );
}

export default Auth;