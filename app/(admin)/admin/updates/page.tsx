import "@/app/(admin)/admin.css";
import {
  Plus,
  Bell,
  Eye,
  Pencil,
  Trash2,
  TrendingUp,
  Zap,
  Bug,
  Shield,
  Star,
} from "lucide-react";

const stats = [
  { label: "Total Updates", value: "86", delta: "all time" },
  { label: "This Month", value: "4", delta: "+1 vs last" },
  { label: "Avg Read Rate", value: "71.4%", delta: "+3.2%" },
  { label: "Subscribers", value: "18.3K", delta: "+6.1%" },
];

const updates = [
  {
    version: "v2.4.0",
    title: "AI Writing Assistant & Batch Approvals",
    type: "feature",
    date: "Apr 22, 2024",
    author: "Admin",
    readRate: "74%",
    status: "published",
    highlights: [
      "New AI writing assistant for students",
      "Admins can now bulk-approve submissions",
      "Improved search with semantic matching",
    ],
  },
  {
    version: "v2.3.2",
    title: "Performance Improvements & Bug Fixes",
    type: "patch",
    date: "Apr 10, 2024",
    author: "Admin",
    readRate: "68%",
    status: "published",
    highlights: [
      "40% faster resource loading",
      "Fixed PDF preview crash on mobile",
      "Resolved duplicate notification issue",
    ],
  },
  {
    version: "v2.3.0",
    title: "New Resource Categories & Tagging System",
    type: "feature",
    date: "Mar 28, 2024",
    author: "Admin",
    readRate: "79%",
    status: "published",
    highlights: [
      "6 new resource categories added",
      "Tag-based filtering on resource browser",
      "Lecturers can now create course collections",
    ],
  },
  {
    version: "v2.2.5",
    title: "Security Patch — Authentication Hardening",
    type: "security",
    date: "Mar 15, 2024",
    author: "Admin",
    readRate: "61%",
    status: "published",
    highlights: [
      "Enforced 2FA for admin accounts",
      "Session token rotation on login",
      "Improved rate limiting on API endpoints",
    ],
  },
  {
    version: "v2.5.0",
    title: "Mobile App & Offline Downloads",
    type: "feature",
    date: "—",
    author: "Admin",
    readRate: "—",
    status: "draft",
    highlights: [
      "Native iOS and Android app",
      "Offline resource access",
      "Push notifications for new resources",
    ],
  },
];

const typeIcon: Record<string, React.ElementType> = {
  feature: Star,
  patch: Bug,
  security: Shield,
};
const typeClass: Record<string, string> = {
  feature: "badge-approved",
  patch: "badge-pending",
  security: "badge-active",
};

export default function AdminUpdates() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Updates</h1>
          <p className="page-subtitle">
            Publish and manage platform version updates and changelogs.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <Bell size={14} /> Notify Subscribers
          </button>
          <button className="btn btn-primary">
            <Plus size={14} /> New Update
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

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {updates.map((u) => {
          const Icon = typeIcon[u.type] ?? Zap;
          return (
            <div className="card" key={u.version} style={{ display: "flex" }}>
              {/* Left accent */}
              <div
                style={{
                  width: 4,
                  borderRadius: "var(--radius-lg) 0 0 var(--radius-lg)",
                  background:
                    u.status === "draft"
                      ? "var(--gray-700)"
                      : "var(--gray-500)",
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  flex: 1,
                  padding: "20px 24px",
                  display: "flex",
                  gap: 20,
                }}
              >
                {/* Version badge */}
                <div style={{ flexShrink: 0, width: 76 }}>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "var(--white)",
                      letterSpacing: "0.03em",
                      marginBottom: 6,
                    }}
                  >
                    {u.version}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      fontFamily: "var(--font-mono)",
                      color: "var(--text-muted)",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {u.date}
                  </div>
                </div>

                {/* Content */}
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      className={`badge ${
                        typeClass[u.type] ?? "badge-pending"
                      }`}
                      style={{
                        fontSize: 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Icon size={9} />{" "}
                      {u.type.charAt(0).toUpperCase() + u.type.slice(1)}
                    </span>
                    <span
                      className={`badge badge-${
                        u.status === "published" ? "approved" : "inactive"
                      }`}
                      style={{ fontSize: 10 }}
                    >
                      {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                    </span>
                  </div>
                  <div
                    style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}
                  >
                    {u.title}
                  </div>
                  <ul
                    style={{
                      listStyle: "none",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    {u.highlights.map((h) => (
                      <li
                        key={h}
                        style={{
                          fontSize: 12,
                          color: "var(--text-secondary)",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <span
                          style={{
                            width: 4,
                            height: 4,
                            borderRadius: "50%",
                            background: "var(--gray-500)",
                            flexShrink: 0,
                          }}
                        />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Meta */}
                <div
                  style={{
                    flexShrink: 0,
                    textAlign: "right",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                        marginBottom: 4,
                      }}
                    >
                      Read Rate
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 600 }}>
                      {u.readRate}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted)",
                        marginTop: 2,
                      }}
                    >
                      by {u.author}
                    </div>
                  </div>
                  <div
                    className="action-btns"
                    style={{ justifyContent: "flex-end" }}
                  >
                    <button className="action-btn" title="View">
                      <Eye size={12} />
                    </button>
                    <button className="action-btn" title="Edit">
                      <Pencil size={12} />
                    </button>
                    <button className="action-btn" title="Delete">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
