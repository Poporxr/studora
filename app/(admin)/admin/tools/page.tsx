import "@/app/(admin)/admin.css";
import {
  Plus,
  Eye,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Cpu,
  Wand2,
  FileSearch,
  BrainCircuit,
  MessageSquare,
  TrendingUp,
  Users,
  Zap,
  Settings,
} from "lucide-react";

const stats = [
  { label: "Total Tools", value: "12", delta: "+2 new", up: true },
  { label: "Active Tools", value: "9", delta: "75%", up: true },
  { label: "AI Tool Usage", value: "12,847", delta: "+12.5%", up: true },
  { label: "Unique Users", value: "4,201", delta: "+8.3%", up: true },
];

const tools = [
  {
    name: "AI Writing Assistant",
    description:
      "Helps students improve writing quality with AI-powered suggestions and grammar corrections.",
    icon: Wand2,
    category: "AI",
    users: 3842,
    usageThisWeek: "5,201",
    plan: "Premium",
    status: "active",
    version: "2.1.0",
  },
  {
    name: "Plagiarism Checker",
    description:
      "Scans submitted resources against a database to detect plagiarism and similarity.",
    icon: FileSearch,
    category: "Moderation",
    users: 2104,
    usageThisWeek: "3,847",
    plan: "All Plans",
    status: "active",
    version: "1.4.2",
  },
  {
    name: "Smart Summarizer",
    description:
      "Generates concise summaries of long PDFs and lecture notes using NLP models.",
    icon: BrainCircuit,
    category: "AI",
    users: 1903,
    usageThisWeek: "2,109",
    plan: "Premium",
    status: "active",
    version: "1.2.0",
  },
  {
    name: "Study Q&A Bot",
    description:
      "Answers course-related questions using a RAG pipeline on uploaded course materials.",
    icon: MessageSquare,
    category: "AI",
    users: 1241,
    usageThisWeek: "1,690",
    plan: "Premium",
    status: "active",
    version: "1.0.4",
  },
  {
    name: "Resource Recommender",
    description:
      "Recommends relevant resources to students based on their course and browsing history.",
    icon: Zap,
    category: "ML",
    users: 987,
    usageThisWeek: "4,302",
    plan: "All Plans",
    status: "active",
    version: "1.1.0",
  },
  {
    name: "Code Formatter",
    description:
      "Formats and highlights code snippets in uploaded documents for CS students.",
    icon: Cpu,
    category: "Utility",
    users: 412,
    usageThisWeek: "891",
    plan: "Free",
    status: "active",
    version: "1.0.1",
  },
  {
    name: "Lecture Transcriber",
    description:
      "Converts audio lecture recordings to searchable transcripts. Currently in beta.",
    icon: BrainCircuit,
    category: "AI",
    users: 0,
    usageThisWeek: "0",
    plan: "Premium",
    status: "inactive",
    version: "0.9.0-beta",
  },
];

const categoryColors: Record<string, string> = {
  AI: "badge-approved",
  Moderation: "badge-active",
  ML: "badge-pending",
  Utility: "badge-pending",
};

const planColors: Record<string, string> = {
  Premium: "badge-approved",
  "All Plans": "badge-active",
  Free: "badge-pending",
};

export default function AdminTools() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tools</h1>
          <p className="page-subtitle">
            Configure and manage AI tools available on the platform.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <Settings size={14} /> Configure API Keys
          </button>
          <button className="btn btn-primary">
            <Plus size={14} /> Add Tool
          </button>
        </div>
      </div>

      <div
        className="stats-grid"
        style={{ gridTemplateColumns: "repeat(4,1fr)" }}
      >
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-label">{s.label}</div>
            <div className="stat-card-value">{s.value}</div>
            <div className="stat-card-delta">
              <TrendingUp size={10} className="delta-up" />
              <span className="delta-up">{s.delta}</span>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
          gap: 16,
        }}
      >
        {tools.map((t) => {
          const Icon = t.icon;
          return (
            <div
              className="card"
              key={t.name}
              style={{ display: "flex", flexDirection: "column" }}
            >
              <div className="card-body" style={{ flex: 1 }}>
                {/* Header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 12 }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-md)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>
                        {t.name}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontFamily: "var(--font-mono)",
                          color: "var(--text-muted)",
                          marginTop: 2,
                        }}
                      >
                        v{t.version}
                      </div>
                    </div>
                  </div>
                  <button
                    className="action-btn"
                    title={t.status === "active" ? "Disable" : "Enable"}
                    style={{
                      color:
                        t.status === "active"
                          ? "var(--gray-300)"
                          : "var(--gray-600)",
                    }}
                  >
                    {t.status === "active" ? (
                      <ToggleRight size={18} />
                    ) : (
                      <ToggleLeft size={18} />
                    )}
                  </button>
                </div>

                {/* Description */}
                <p
                  style={{
                    fontSize: 12,
                    color: "var(--text-secondary)",
                    lineHeight: 1.6,
                    marginBottom: 14,
                  }}
                >
                  {t.description}
                </p>

                {/* Badges */}
                <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
                  <span
                    className={`badge ${
                      categoryColors[t.category] ?? "badge-pending"
                    }`}
                    style={{ fontSize: 10 }}
                  >
                    {t.category}
                  </span>
                  <span
                    className={`badge ${planColors[t.plan] ?? "badge-pending"}`}
                    style={{ fontSize: 10 }}
                  >
                    {t.plan}
                  </span>
                  <span
                    className={`badge badge-${
                      t.status === "active" ? "approved" : "inactive"
                    }`}
                    style={{ fontSize: 10 }}
                  >
                    {t.status.charAt(0).toUpperCase() + t.status.slice(1)}
                  </span>
                </div>

                {/* Stats row */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                    paddingTop: 14,
                    borderTop: "1px solid var(--border)",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <Users size={12} style={{ color: "var(--text-muted)" }} />
                    <span
                      style={{ fontSize: 12, color: "var(--text-secondary)" }}
                    >
                      {t.users.toLocaleString()} users
                    </span>
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <TrendingUp
                      size={12}
                      style={{ color: "var(--text-muted)" }}
                    />
                    <span
                      style={{ fontSize: 12, color: "var(--text-secondary)" }}
                    >
                      {t.usageThisWeek} this week
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer actions */}
              <div
                style={{
                  borderTop: "1px solid var(--border)",
                  padding: "12px 20px",
                  display: "flex",
                  gap: 8,
                }}
              >
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 12, flex: 1, justifyContent: "center" }}
                >
                  <Eye size={12} /> View Stats
                </button>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 12, flex: 1, justifyContent: "center" }}
                >
                  <Pencil size={12} /> Configure
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
