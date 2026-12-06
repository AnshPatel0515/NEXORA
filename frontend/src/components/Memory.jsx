
import { useState } from "react";
import {
    Brain,
    Database,
    Search,
    Plus,
    Trash2,
    Bot,
    FolderKanban
} from "lucide-react";
import "./Memory.css";

function Memory() {
    const [activeTab, setActiveTab] = useState("Agent Memory");
    const [search, setSearch] = useState("");

    const [memories, setMemories] = useState([]);

    const [showForm, setShowForm] = useState(false);
    const [memoryKey, setMemoryKey] = useState("");
    const [content, setContent] = useState("");

    const filteredMemories = memories.filter((item) =>
        `${item.memoryKey} ${item.content}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const addMemory = (e) => {
        e.preventDefault();

        if (!memoryKey.trim() || !content.trim()) return;

        setMemories((prev) => [
            ...prev,
            {
                id: Date.now(),
                memoryKey,
                content,
                type: activeTab
            }
        ]);

        setMemoryKey("");
        setContent("");
        setShowForm(false);
    };

    const deleteMemory = (id) => {
        setMemories((prev) =>
            prev.filter((item) => item.id !== id)
        );
    };

    return (
        <div className="memory-page">

            <div className="memory-header">
                <div>
                    <div className="memory-eyebrow">
                        <Brain size={16} /> AI MEMORY INFRASTRUCTURE
                    </div>
                    <h1>Memory Center</h1>
                    <p>Manage long-term memory for your AI agents and projects.</p>
                </div>

                <button
                    className="memory-add-btn"
                    onClick={() => setShowForm(!showForm)}
                >
                    <Plus size={17} />
                    Add Memory
                </button>
            </div>

            <div className="memory-stats">
                <div className="memory-stat-card">
                    <Database />
                    <span>Total Memories</span>
                    <h2>{memories.length}</h2>
                </div>

                <div className="memory-stat-card">
                    <Bot />
                    <span>Agent Memories</span>
                    <h2>
                        {memories.filter(
                            (m) => m.type === "Agent Memory"
                        ).length}
                    </h2>
                </div>

                <div className="memory-stat-card">
                    <FolderKanban />
                    <span>Project Memories</span>
                    <h2>
                        {memories.filter(
                            (m) => m.type === "Project Memory"
                        ).length}
                    </h2>
                </div>
            </div>

            <div className="memory-panel">

                <div className="memory-tabs">
                    <button
                        className={activeTab === "Agent Memory" ? "active" : ""}
                        onClick={() => setActiveTab("Agent Memory")}
                    >
                        <Bot size={16} /> Agent Memory
                    </button>

                    <button
                        className={activeTab === "Project Memory" ? "active" : ""}
                        onClick={() => setActiveTab("Project Memory")}
                    >
                        <FolderKanban size={16} /> Project Memory
                    </button>
                </div>

                <div className="memory-toolbar">
                    <div className="memory-search">
                        <Search size={17} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search memories..."
                        />
                    </div>
                </div>

                {showForm && (
                    <form className="memory-form" onSubmit={addMemory}>
                        <h3>Add New Memory</h3>

                        <input
                            value={memoryKey}
                            onChange={(e) => setMemoryKey(e.target.value)}
                            placeholder="Memory title"
                            required
                        />

                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Enter memory content..."
                            required
                        />

                        <button type="submit">Save Memory</button>
                    </form>
                )}

                <div className="memory-list">
                    {filteredMemories
                        .filter((item) => item.type === activeTab)
                        .map((item) => (
                            <div className="memory-item" key={item.id}>
                                <div>
                                    <h3>{item.memoryKey}</h3>
                                    <p>{item.content}</p>
                                </div>

                                <button
                                    onClick={() => deleteMemory(item.id)}
                                    title="Delete memory"
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>
                        ))}

                    {filteredMemories.filter(
                        (item) => item.type === activeTab
                    ).length === 0 && (
                        <div className="memory-empty">
                            <Brain size={35} />
                            <h3>No Memories Yet</h3>
                            <p>Add your first memory to get started.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Memory;
