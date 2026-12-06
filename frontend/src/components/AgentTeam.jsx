import {
    Bot,
    Code2,
    Bug,
    FlaskConical,
    ShieldCheck,
    Rocket,
    Activity,
    ArrowUpRight
} from "lucide-react";

import { motion } from "framer-motion";

const agents = [
    {
        name: "Architect",
        role: "System Design",
        description: "Designing architecture",
        status: "Active",
        icon: Bot,
        color: "#3B82F6"
    },
    {
        name: "Developer",
        role: "Code Generation",
        description: "Generating code",
        status: "Working",
        icon: Code2,
        color: "#06B6D4"
    },
    {
        name: "Debugger",
        role: "Error Detection",
        description: "Analyzing errors",
        status: "Scanning",
        icon: Bug,
        color: "#8B5CF6"
    },
    {
        name: "Tester",
        role: "Automated Testing",
        description: "Running tests",
        status: "Active",
        icon: FlaskConical,
        color: "#A855F7"
    },
    {
        name: "Security",
        role: "Security Analysis",
        description: "Monitoring security",
        status: "Monitoring",
        icon: ShieldCheck,
        color: "#10B981"
    },
    {
        name: "Deployer",
        role: "Deployment",
        description: "Deployment ready",
        status: "Ready",
        icon: Rocket,
        color: "#F59E0B"
    }
];

function AgentTeam() {

    return (

        <section className="mt-8">

            {/* SECTION HEADER */}

            <div className="flex justify-between items-center mb-6">

                <div>

                    <h2 className="text-xl font-bold text-white">
                        AI Agents Team
                    </h2>

                    <p className="text-gray-500 text-sm mt-1">
                        Your intelligent autonomous workforce
                    </p>

                </div>

                <div className="flex items-center gap-2 text-green-400 text-sm">

                    <Activity size={17} />

                    <span>Team Active</span>

                </div>

            </div>

            {/* AGENT GRID */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                {agents.map((agent, index) => {

                    const Icon = agent.icon;

                    return (

                        <motion.div

                            key={agent.name}

                            initial={{ opacity: 0, y: 25 }}

                            animate={{ opacity: 1, y: 0 }}

                            transition={{
                                duration: 0.5,
                                delay: index * 0.1
                            }}

                            whileHover={{
                                y: -6,
                                scale: 1.02
                            }}

                            className="relative overflow-hidden bg-[#0B1426] border border-blue-500/20 rounded-2xl p-5 hover:border-blue-400/60 transition-all duration-300"

                        >

                            {/* GLOW */}

                            <div

                                className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl opacity-10"

                                style={{
                                    backgroundColor: agent.color
                                }}

                            />

                            {/* ICON */}

                            <div className="flex justify-between items-center">

                                <div

                                    className="w-14 h-14 rounded-2xl flex items-center justify-center"

                                    style={{
                                        backgroundColor: `${agent.color}20`,
                                        color: agent.color
                                    }}

                                >

                                    <Icon size={30} />

                                </div>

                                <ArrowUpRight
                                    size={20}
                                    className="text-gray-500"
                                />

                            </div>

                            {/* AGENT INFO */}

                            <div className="mt-5">

                                <h3 className="text-lg font-bold text-white">
                                    {agent.name}
                                </h3>

                                <p className="text-sm text-gray-400 mt-1">
                                    {agent.role}
                                </p>

                            </div>

                            {/* DESCRIPTION */}

                            <p className="text-xs text-gray-500 mt-4">
                                {agent.description}
                            </p>

                            {/* STATUS */}

                            <div className="flex justify-between items-center mt-5 pt-4 border-t border-white/10">

                                <span className="text-xs text-gray-400">
                                    Status
                                </span>

                                <span
                                    className="text-xs font-medium"
                                    style={{
                                        color: agent.color
                                    }}
                                >

                                    ● {agent.status}

                                </span>

                            </div>

                        </motion.div>

                    );

                })}

            </div>

        </section>

    );

}

export default AgentTeam;