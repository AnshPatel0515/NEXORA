import { useState, useEffect, useRef, useCallback } from "react";

import {
    Bot,
    Send,
    ArrowLeft,
    User,
    Sparkles,
    Trash2,
    Copy,
    Check,
    Play,
    Pause,
    RefreshCw
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

import {
    getAgents,
    getChatHistory,
    sendChatMessage,
    clearAgentChat
} from "../Services/agentService";

import { addActivity } from "../Services/activityService";

import "./AgentChat.css";


// ==========================================
// CODE BLOCK COMPONENT
// ==========================================

function CodeBlock({ language, children }) {

    const [copied, setCopied] = useState(false);

    const code = String(children).replace(/\n$/, "");

    const copyCode = async () => {

        try {

            await navigator.clipboard.writeText(code);

            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2000);

        } catch (error) {

            console.error("Unable to copy code:", error);

        }

    };

    return (

        <div style={{
            margin: "18px 0",
            borderRadius: "12px",
            overflow: "hidden",
            border: "1px solid #294568",
            background: "#101827"
        }}>

            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 15px",
                background: "#17243a",
                color: "#b7c8df",
                fontSize: "12px"
            }}>

                <span>{language || "Code"}</span>

                <button
                    onClick={copyCode}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        background: "transparent",
                        color: "#dceaff",
                        border: "none",
                        cursor: "pointer"
                    }}
                >

                    {copied ? <Check size={15} /> : <Copy size={15} />}

                    {copied ? "Copied!" : "Copy code"}

                </button>

            </div>

            <SyntaxHighlighter
                language={language || "text"}
                style={oneDark}
                showLineNumbers
                wrapLongLines
                customStyle={{
                    margin: 0,
                    padding: "18px",
                    background: "#101827",
                    fontSize: "13px",
                    lineHeight: "1.7"
                }}
            >

                {code}

            </SyntaxHighlighter>

        </div>

    );

}


// ==========================================
// MARKDOWN RENDERER
// ==========================================

function MarkdownMessage({ content }) {

    return (

        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{

                code({ className, children, ...props }) {

                    const match = /language-(\w+)/.exec(
                        className || ""
                    );

                    const isBlock = Boolean(match);

                    if (!isBlock) {

                        return (

                            <code
                                style={{
                                    background: "#1c2c46",
                                    color: "#8ee7ff",
                                    padding: "3px 6px",
                                    borderRadius: "5px",
                                    fontSize: "0.9em"
                                }}
                                {...props}
                            >

                                {children}

                            </code>

                        );

                    }

                    return (

                        <CodeBlock
                            language={match[1]}
                        >

                            {children}

                        </CodeBlock>

                    );

                },

                pre({ children }) {
                    return <>{children}</>;
                },

                p({ children }) {

                    return (

                        <p style={{
                            lineHeight: "1.8",
                            margin: "10px 0",
                            overflowWrap: "anywhere"
                        }}>

                            {children}

                        </p>

                    );

                },

                h1({ children }) {
                    return <h1 style={{ margin: "20px 0 12px" }}>{children}</h1>;
                },

                h2({ children }) {
                    return <h2 style={{ margin: "18px 0 10px" }}>{children}</h2>;
                },

                h3({ children }) {
                    return <h3 style={{ margin: "15px 0 8px" }}>{children}</h3>;
                },

                ul({ children }) {

                    return (

                        <ul style={{
                            paddingLeft: "24px",
                            lineHeight: "1.9"
                        }}>

                            {children}

                        </ul>

                    );

                },

                ol({ children }) {

                    return (

                        <ol style={{
                            paddingLeft: "24px",
                            lineHeight: "1.9"
                        }}>

                            {children}

                        </ol>

                    );

                },

                li({ children }) {
                    return <li style={{ marginBottom: "5px" }}>{children}</li>;
                },

                blockquote({ children }) {

                    return (

                        <blockquote style={{
                            borderLeft: "3px solid #6655ff",
                            paddingLeft: "15px",
                            margin: "15px 0",
                            color: "#aebed4"
                        }}>

                            {children}

                        </blockquote>

                    );

                },

                table({ children }) {

                    return (

                        <div style={{ overflowX: "auto" }}>

                            <table style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                margin: "15px 0"
                            }}>

                                {children}

                            </table>

                        </div>

                    );

                },

                th({ children }) {

                    return (

                        <th style={{
                            border: "1px solid #294568",
                            padding: "10px",
                            textAlign: "left",
                            background: "#17243a"
                        }}>

                            {children}

                        </th>

                    );

                },

                td({ children }) {

                    return (

                        <td style={{
                            border: "1px solid #294568",
                            padding: "10px"
                        }}>

                            {children}

                        </td>

                    );

                }

            }}
        >

            {content}

        </ReactMarkdown>

    );

}


// ==========================================
// MAIN AGENT CHAT
// ==========================================

function AgentChat({ agent, onBack }) {

    const [message, setMessage] = useState("");

    const [messages, setMessages] = useState([]);

    const [loading, setLoading] = useState(true);

    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");

    const [agentStatus, setAgentStatus] = useState(
        agent.status || "Stopped"
    );

    const [refreshingStatus, setRefreshingStatus] = useState(false);

    const messagesEndRef = useRef(null);

    const greeting = {
        id: "welcome",
        role: "assistant",
        content: `Hello! I am ${agent.name}. How can I help you today?`
    };

    const isRunning = agentStatus === "Running";


    // ======================================
    // REFRESH AGENT STATUS
    // ======================================

    const refreshAgentStatus = useCallback(async () => {

        try {

            setRefreshingStatus(true);

            const data = await getAgents();

            if (Array.isArray(data)) {

                const latestAgent = data.find(
                    (item) => item.id === agent.id
                );

                if (latestAgent) {

                    setAgentStatus(
                        latestAgent.status || "Stopped"
                    );

                }

            }

        } catch (error) {

            console.error(
                "Unable to refresh agent status:",
                error
            );

        } finally {

            setRefreshingStatus(false);

        }

    }, [agent.id]);


    // ======================================
    // SYNC STATUS WITH AGENT PROP
    // ======================================

    useEffect(() => {

        setAgentStatus(agent.status || "Stopped");

    }, [agent.id, agent.status]);


    // ======================================
    // AUTOMATIC STATUS REFRESH
    // ======================================

    useEffect(() => {

        refreshAgentStatus();

        const interval = setInterval(() => {

            refreshAgentStatus();

        }, 5000);

        const handleFocus = () => {
            refreshAgentStatus();
        };

        window.addEventListener("focus", handleFocus);

        return () => {

            clearInterval(interval);

            window.removeEventListener(
                "focus",
                handleFocus
            );

        };

    }, [refreshAgentStatus]);


    // ======================================
    // LOAD CHAT HISTORY
    // ======================================

    const fetchMessages = useCallback(async () => {

        try {

            setLoading(true);

            setError("");

            const data = await getChatHistory(agent.id);

            setMessages(
                data.length > 0
                    ? data
                    : [greeting]
            );

        } catch (error) {

            setError(error.message || "Unable to load chat history.");

        } finally {

            setLoading(false);

        }

    }, [agent.id, agent.name]);


    // ======================================
    // LOAD HISTORY
    // ======================================

    useEffect(() => {

        fetchMessages();

        addActivity({

            title: "Agent Chat Opened",

            description: `Owner opened the chat of agent "${agent.name}".`,

            category: "Agents",

            status: "Success"

        });

    }, [agent.id, fetchMessages]);


    // ======================================
    // AUTO SCROLL
    // ======================================

    useEffect(() => {

        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });

    }, [messages]);


    // ======================================
    // SEND MESSAGE
    // ======================================

    const sendMessage = async (event) => {

        event.preventDefault();

        const trimmedMessage = message.trim();

        if (!trimmedMessage || sending) return;

        // FRONTEND EXECUTION GUARD

        if (!isRunning) {

            setError(
                "This agent is stopped. Start the agent before sending messages."
            );

            return;

        }

        try {

            setSending(true);

            setError("");

            const response = await sendChatMessage(
                agent.id,
                trimmedMessage
            );

            setMessages((current) => {

                const updatedMessages = current.filter(
                    (item) => item.id !== "welcome"
                );

                return [
                    ...updatedMessages,
                    ...response
                ];

            });

            setMessage("");

            addActivity({

                title: "Agent Message Sent",

                description: `Owner sent a message to agent "${agent.name}".`,

                category: "Agents",

                status: "Success"

            });

        } catch (error) {

            const statusCode =
                error.status ||
                error.statusCode ||
                error.response?.status;

            if (statusCode === 409) {

                setAgentStatus("Stopped");

                setError(
                    "Agent is stopped. Start the agent again to continue chatting."
                );

            } else {

                setError(
                    error.message || "Unable to send message. Please try again."
                );

            }

        } finally {

            setSending(false);

        }

    };


    // ======================================
    // CLEAR CHAT
    // ======================================

    const clearChat = async () => {

        const confirmed = window.confirm(
            `Are you sure you want to clear the chat history with "${agent.name}"?`
        );

        if (!confirmed) return;

        try {

            setError("");

            await clearAgentChat(agent.id);

            setMessages([greeting]);

            addActivity({

                title: "Agent Chat Cleared",

                description: `Owner cleared the chat history of agent "${agent.name}".`,

                category: "Agents",

                status: "Success"

            });

        } catch (error) {

            setError(
                error.message || "Chat history could not be cleared."
            );

        }

    };


    // ======================================
    // RENDER UI
    // ======================================

    return (

        <div className="agent-chat-page">

            {/* CHAT HEADER */}

            <div className="agent-chat-header">

                <button
                    className="chat-back-btn"
                    onClick={onBack}
                >

                    <ArrowLeft size={18} />

                    Back to Agents

                </button>


                <div className="chat-agent-info">

                    <div className="chat-agent-avatar">

                        <Bot size={22} />

                    </div>


                    <div>

                        <h2>{agent.name}</h2>

                        <span>

                            <span
                                className="chat-online-dot"
                                style={{
                                    background: isRunning
                                        ? "#22c55e"
                                        : "#ef4444"
                                }}
                            />

                            {agentStatus} · {agent.model}

                        </span>

                    </div>

                </div>


                <button
                    className="chat-clear-btn"
                    onClick={clearChat}
                    title="Clear Chat"
                >

                    <Trash2 size={18} />

                </button>

            </div>


            {/* AGENT STATUS BANNER */}

            {!isRunning && (

                <div style={{
                    margin: "14px 18px",
                    padding: "16px",
                    borderRadius: "12px",
                    border: "1px solid rgba(255, 100, 100, 0.3)",
                    background: "rgba(255, 70, 70, 0.08)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap"
                }}>

                    <div>

                        <strong style={{
                            color: "#ff8585",
                            display: "block",
                            marginBottom: "5px"
                        }}>

                            Agent is currently stopped

                        </strong>

                        <span style={{
                            color: "#b8c3d6",
                            fontSize: "13px"
                        }}>

                            Start this agent from Agent Center to enable AI chat.

                        </span>

                    </div>


                    <button
                        type="button"
                        onClick={refreshAgentStatus}
                        disabled={refreshingStatus}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                            padding: "9px 13px",
                            borderRadius: "8px",
                            border: "1px solid rgba(255,255,255,0.15)",
                            background: "rgba(255,255,255,0.06)",
                            color: "#e5eaff",
                            cursor: "pointer"
                        }}
                    >

                        <RefreshCw
                            size={15}
                            style={{
                                animation: refreshingStatus
                                    ? "agentStatusSpin 1s linear infinite"
                                    : "none"
                            }}
                        />

                        Refresh Status

                    </button>

                </div>

            )}


            {isRunning && (

                <div style={{
                    margin: "14px 18px",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    background: "rgba(34, 197, 94, 0.08)",
                    border: "1px solid rgba(34, 197, 94, 0.2)",
                    color: "#86efac",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                }}>

                    <Play size={15} />

                    Agent is running and ready to receive messages.

                </div>

            )}


            {/* CHAT MESSAGES */}

            <div className="agent-chat-messages">

                {loading ? (

                    <p>Loading chat history...</p>

                ) : (

                    messages.map((msg) => (

                        <div
                            key={msg.id}
                            className={`chat-message ${msg.role === "user"
                                    ? "user-message"
                                    : "assistant-message"
                                }`}
                        >

                            <div className="chat-message-avatar">

                                {msg.role === "user" ? (

                                    <User size={17} />

                                ) : (

                                    <Bot size={17} />

                                )}

                            </div>


                            <div className="chat-message-content">

                                <span>

                                    {msg.role === "user"
                                        ? "You"
                                        : agent.name}

                                </span>

                                <MarkdownMessage
                                    content={msg.content}
                                />

                            </div>

                        </div>

                    ))

                )}

                <div ref={messagesEndRef} />

            </div>


            {/* ERROR */}

            {error && (

                <div style={{
                    color: "#ff7777",
                    padding: "10px 18px",
                    fontSize: "13px"
                }}>

                    {error}

                    <button
                        onClick={fetchMessages}
                        style={{
                            marginLeft: "12px",
                            cursor: "pointer"
                        }}
                    >

                        Reload History

                    </button>

                </div>

            )}


            {/* CHAT INPUT */}

            <div className="agent-chat-input-area">

                <div className="chat-input-hint">

                    <Sparkles size={14} />

                    Chat with your individual AI agent

                </div>


                <form
                    className="agent-chat-input"
                    onSubmit={sendMessage}
                >

                    <input
                        type="text"
                        placeholder={
                            isRunning
                                ? `Message ${agent.name}...`
                                : "Start agent to enable chat..."
                        }
                        value={message}
                        onChange={(event) =>
                            setMessage(event.target.value)
                        }
                        disabled={
                            !isRunning ||
                            sending ||
                            loading
                        }
                    />


                    <button
                        type="submit"
                        disabled={
                            !isRunning ||
                            sending ||
                            loading ||
                            !message.trim()
                        }
                        title={
                            isRunning
                                ? "Send message"
                                : "Agent is stopped"
                        }
                    >

                        <Send size={18} />

                    </button>

                </form>


                <p className="chat-demo-warning">

                    {!isRunning
                        ? "Agent stopped · Chat execution disabled"
                        : sending
                            ? "AI is thinking..."
                            : "Powered by NEXORA AI · Qwen2.5"}

                </p>

            </div>


            <style>{`

                @keyframes agentStatusSpin {

                    from {
                        transform: rotate(0deg);
                    }

                    to {
                        transform: rotate(360deg);
                    }

                }

            `}</style>

        </div>

    );

}

export default AgentChat;