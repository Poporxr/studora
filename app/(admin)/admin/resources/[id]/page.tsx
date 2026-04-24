import "@/app/(admin)/admin.css";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  Download,
  Users,
  Tag,
  FileText,
  HardDrive,
  BookOpen,
  Calendar,
  Clock,
  MoreVertical,
  CheckCircle,
  XCircle,
  BarChart2,
} from "lucide-react";

// In a real app, you'd fetch by params.id
export default function ResourceDetail({ params }: { params: { id: string } }) {
  return (
    <>
      {/* Breadcrumb */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          color: "var(--text-muted)",
          fontFamily: "var(--font-mono)",
          marginBottom: 24,
        }}
      >
        <Link
          href="/admin/dashboard"
          style={{ color: "var(--text-muted)", textDecoration: "none" }}
        >
          Dashboard
        </Link>
        <span>/</span>
        <Link
          href="/admin/resources"
          style={{ color: "var(--text-muted)", textDecoration: "none" }}
        >
          Resources
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text-secondary)" }}>
          Data Structures Lecture Notes.pdf
        </span>
      </div>

      <Link
        href="/admin/resources"
        className="btn btn-ghost"
        style={{ marginBottom: 20, gap: 6, fontSize: 13 }}
      >
        <ArrowLeft size={14} /> Back to Resources
      </Link>

      {/* Title row */}
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            className="file-icon file-icon-pdf"
            style={{
              width: 56,
              height: 56,
              fontSize: 12,
              borderRadius: "var(--radius-md)",
            }}
          >
            PDF
          </div>
          <div>
            <div
              style={{
                fontSize: 11,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.08em",
                color: "var(--gray-400)",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Pending Review
            </div>
            <h1 className="page-title" style={{ marginBottom: 4 }}>
              Data Structures Lecture Notes.pdf
            </h1>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
              <span>CSC 203</span> <span style={{ margin: "0 6px" }}>·</span>{" "}
              <span>Computer Science</span>
              <span style={{ margin: "0 6px" }}>·</span>{" "}
              <span>
                Uploaded by{" "}
                <strong style={{ color: "var(--text-secondary)" }}>
                  John Doe
                </strong>{" "}
                · john.doe@student.edu · 2 hours ago
              </span>
            </div>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <MoreVertical size={14} /> More Actions
          </button>
          <button className="btn btn-danger">
            <XCircle size={14} /> Reject
          </button>
          <button className="btn btn-primary">
            <CheckCircle size={14} /> Approve Resource
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 0,
          borderBottom: "1px solid var(--border)",
          marginBottom: 24,
        }}
      >
        {[
          "Overview",
          "Activity",
          "Preview",
          "Comments (8)",
          "Version History",
        ].map((tab, i) => (
          <button
            key={tab}
            style={{
              padding: "9px 16px",
              fontSize: 13,
              background: "none",
              border: "none",
              borderBottom:
                i === 0 ? "2px solid var(--white)" : "2px solid transparent",
              color: i === 0 ? "var(--white)" : "var(--text-muted)",
              cursor: "pointer",
              fontFamily: "var(--font-display)",
              transition: "color 0.15s",
              marginBottom: -1,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="three-col" style={{ alignItems: "start" }}>
        {/* Left: resource details */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Resource Details</div>
          </div>
          <div className="card-body">
            <p
              style={{
                fontSize: 13,
                color: "var(--text-secondary)",
                lineHeight: 1.6,
                marginBottom: 20,
              }}
            >
              Complete lecture notes covering arrays, linked lists, stacks,
              queues, trees, and graph implementations. Includes examples and
              practice problems.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 16,
                marginBottom: 20,
              }}
            >
              {[
                { label: "File Size", value: "2.4 MB", icon: HardDrive },
                { label: "Pages", value: "48", icon: FileText },
                { label: "File Type", value: "PDF Document", icon: FileText },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    padding: "12px 14px",
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text-muted)",
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      marginBottom: 6,
                    }}
                  >
                    {m.label}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{m.value}</div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 16,
                marginBottom: 20,
              }}
            >
              {[
                { label: "Course Code", value: "CSC 203", icon: BookOpen },
                { label: "Academic Year", value: "2023/2024", icon: Calendar },
                { label: "Semester", value: "Second Semester", icon: Clock },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    padding: "12px 14px",
                    background: "var(--bg-card)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-md)",
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text-muted)",
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      marginBottom: 6,
                    }}
                  >
                    {m.label}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{m.value}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                  marginBottom: 8,
                }}
              >
                Tags
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["Data Structures", "Algorithms", "Lecture Notes", "CS"].map(
                  (t) => (
                    <span key={t} className="badge badge-pending">
                      {t}
                    </span>
                  )
                )}
              </div>
            </div>

            <div
              style={{
                padding: "12px 14px",
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Original Filename
              </div>
              <div
                style={{
                  fontSize: 12,
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-secondary)",
                }}
              >
                DS_Lecture_Notes_Final.pdf
              </div>
            </div>

            <div
              style={{
                padding: "12px 14px",
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  marginBottom: 4,
                }}
              >
                Storage Path
              </div>
              <div
                style={{
                  fontSize: 11,
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-secondary)",
                }}
              >
                resources/2024/csc203/john-doe/data-structures-notes.pdf
              </div>
            </div>
          </div>

          {/* Uploader */}
          <div
            style={{
              borderTop: "1px solid var(--border)",
              padding: "18px 20px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <div className="card-title">Uploader Information</div>
              <Link
                href="/admin/users"
                className="text-link"
                style={{ fontSize: 12 }}
              >
                View User Profile →
              </Link>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                className="user-avatar"
                style={{ width: 44, height: 44, fontSize: 14 }}
              >
                JD
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>
                    John Doe
                  </span>
                  <span className="badge badge-role badge-student">
                    Student
                  </span>
                </div>
                <div className="user-email">john.doe@student.edu</div>
                <div className="user-email">Computer Science · 200 Level</div>
              </div>
              <div style={{ display: "flex", gap: 20 }}>
                {[
                  ["12", "Resources Uploaded"],
                  ["98%", "Approval Rate"],
                  ["245", "Total Downloads"],
                ].map(([v, l]) => (
                  <div key={l} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 18, fontWeight: 600 }}>{v}</div>
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {l}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: status + analytics */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Status */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Status &amp; Moderation</div>
            </div>
            <div className="card-body">
              <div
                style={{
                  padding: "14px 16px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-mono)",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 6,
                  }}
                >
                  Current Status
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--gray-300)",
                  }}
                >
                  Pending Review
                </div>
                <div className="user-email" style={{ marginTop: 4 }}>
                  Submitted on Apr 30, 2024 · 10:30 AM
                </div>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-secondary)",
                  marginBottom: 8,
                }}
              >
                Review Notes
              </div>
              <textarea
                placeholder="Add review notes..."
                style={{
                  width: "100%",
                  minHeight: 90,
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--text-primary)",
                  padding: "10px 12px",
                  fontSize: 13,
                  fontFamily: "var(--font-display)",
                  resize: "vertical",
                  outline: "none",
                }}
              />
              <button
                className="btn btn-primary"
                style={{
                  marginTop: 10,
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                Save Notes
              </button>
            </div>
          </div>

          {/* Analytics */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Resource Analytics</div>
              <select
                className="filter-select"
                style={{ minWidth: 110, fontSize: 11 }}
              >
                <option>Last 30 Days</option>
              </select>
            </div>
            <div className="card-body">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                {(
                  [
                    ["1,247", "Views", Eye],
                    ["342", "Downloads", Download],
                    ["89", "Unique Users", Users],
                  ] as [
                    string,
                    string,
                    React.ComponentType<{
                      size: number;
                      style?: React.CSSProperties;
                    }>
                  ][]
                ).map(([v, l, Icon]) => (
                  <div
                    key={l}
                    style={{
                      padding: "12px 10px",
                      background: "var(--bg-card)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                      textAlign: "center",
                    }}
                  >
                    <Icon
                      size={14}
                      style={{
                        color: "var(--text-muted)",
                        margin: "0 auto 6px",
                      }}
                    />
                    <div style={{ fontSize: 18, fontWeight: 600 }}>{v}</div>
                    <div
                      style={{
                        fontSize: 10,
                        color: "var(--text-muted)",
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {l}
                    </div>
                  </div>
                ))}
              </div>
              <div className="chart-placeholder" style={{ height: 130 }}>
                <BarChart2 size={20} style={{ opacity: 0.3 }} />
                <span style={{ fontSize: 10, fontFamily: "var(--font-mono)" }}>
                  Connect recharts to render
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
