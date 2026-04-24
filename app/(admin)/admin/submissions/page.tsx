import "@/app/(admin)/admin.css";
import {
  Eye,
  MoreVertical,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  TrendingUp,
  TrendingDown,
  Filter,
} from "lucide-react";

const stats = [
  { label: "Total Submissions", value: "1,284", delta: "+8.3%", up: true },
  { label: "Pending", value: "142", delta: "↓3.4%", up: false },
  { label: "Approved Today", value: "38", delta: "+12.0%", up: true },
  { label: "Rejected Today", value: "7", delta: "↓2.1%", up: false },
  { label: "Avg Review Time", value: "4.2h", delta: "↓18min", up: true },
];

const submissions = [
  {
    title: "Data Structures Lecture Notes.pdf",
    course: "CSC 203",
    type: "Lecture Notes",
    uploader: "John Doe",
    role: "CS Student",
    size: "2.4 MB",
    submitted: "2 hours ago",
    status: "pending",
    ext: "PDF",
  },
  {
    title: "MAT 201 Past Questions.zip",
    course: "MAT 201",
    type: "Past Questions",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    size: "5.1 MB",
    submitted: "5 hours ago",
    status: "pending",
    ext: "ZIP",
  },
  {
    title: "Physics Lab Manual 2024.pdf",
    course: "PHY 101",
    type: "Lab Manual",
    uploader: "Michael Chen",
    role: "Physics",
    size: "12.8 MB",
    submitted: "Yesterday",
    status: "approved",
    ext: "PDF",
  },
  {
    title: "CSC 203 Assignment 2 Solution.docx",
    course: "CSC 203",
    type: "Assignment",
    uploader: "Emily Davis",
    role: "Computer Science",
    size: "3.7 MB",
    submitted: "2 days ago",
    status: "approved",
    ext: "DOCX",
  },
  {
    title: "Chemistry Formulas Sheet.pdf",
    course: "CHM 101",
    type: "Study Guide",
    uploader: "Alex Thompson",
    role: "Chemistry",
    size: "1.2 MB",
    submitted: "3 days ago",
    status: "rejected",
    ext: "PDF",
  },
  {
    title: "Introduction to Algorithms.pptx",
    course: "CSC 203",
    type: "Lecture Slides",
    uploader: "Emily Davis",
    role: "Computer Science",
    size: "8.3 MB",
    submitted: "3 days ago",
    status: "rejected",
    ext: "PPTX",
  },
  {
    title: "BIO 201 Cell Biology Notes.pdf",
    course: "BIO 201",
    type: "Lecture Notes",
    uploader: "Dr. Fatima Ali",
    role: "Biology",
    size: "4.6 MB",
    submitted: "4 days ago",
    status: "approved",
    ext: "PDF",
  },
  {
    title: "CIV 301 Structural Analysis.docx",
    course: "CIV 301",
    type: "Assignment",
    uploader: "James Wilson",
    role: "Civil Engineering",
    size: "2.9 MB",
    submitted: "5 days ago",
    status: "pending",
    ext: "DOCX",
  },
];

const extClass: Record<string, string> = {
  PDF: "file-icon-pdf",
  DOCX: "file-icon-docx",
  ZIP: "file-icon-zip",
  PPTX: "file-icon-pptx",
};

export default function AdminSubmissions() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Submissions</h1>
          <p className="page-subtitle">
            Review and moderate all incoming resource submissions.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <Filter size={14} /> Bulk Actions
          </button>
          <button className="btn btn-primary">
            <CheckCircle size={14} /> Approve Selected
          </button>
        </div>
      </div>

      <div
        className="stats-grid"
        style={{ gridTemplateColumns: "repeat(5,1fr)" }}
      >
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-label">{s.label}</div>
            <div className="stat-card-value">{s.value}</div>
            <div className="stat-card-delta">
              {s.up ? (
                <TrendingUp size={10} className="delta-up" />
              ) : (
                <TrendingDown size={10} className="delta-down" />
              )}
              <span className={s.up ? "delta-up" : "delta-down"}>
                {s.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          padding: "14px 20px",
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Clock size={15} style={{ color: "var(--gray-400)" }} />
        <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          <strong style={{ color: "var(--white)" }}>142 submissions</strong> are
          awaiting review. Oldest pending submission is{" "}
          <strong style={{ color: "var(--gray-300)" }}>3 days old</strong>.
        </span>
        <button
          className="btn btn-secondary"
          style={{ marginLeft: "auto", fontSize: 12 }}
        >
          Review Oldest First
        </button>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 0 }}>
          <div className="filters-row">
            <div className="filter-search">
              <FileText size={13} style={{ color: "var(--text-muted)" }} />
              <input placeholder="Search by title or uploader..." />
            </div>
            <select className="filter-select">
              <option>All Status</option>
              <option>Pending</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>
            <select className="filter-select">
              <option>All Types</option>
              <option>Lecture Notes</option>
              <option>Past Questions</option>
              <option>Assignment</option>
            </select>
            <select className="filter-select">
              <option>All Courses</option>
              <option>CSC 203</option>
              <option>MAT 201</option>
              <option>PHY 101</option>
            </select>
            <div className="filter-divider" />
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>
              Reset
            </button>
            <button className="btn btn-primary" style={{ fontSize: 12 }}>
              Apply Filters
            </button>
          </div>
          <div
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
              marginBottom: 12,
            }}
          >
            Showing 1–10 of 1,284
            <span style={{ float: "right" }}>
              Sort by:{" "}
              <strong style={{ color: "var(--text-secondary)" }}>
                Newest First
              </strong>
            </span>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>
                <input
                  type="checkbox"
                  style={{ accentColor: "var(--white)" }}
                />
              </th>
              <th>File</th>
              <th>Course</th>
              <th>Type</th>
              <th>Submitted By</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((s) => (
              <tr key={s.title}>
                <td>
                  <input
                    type="checkbox"
                    style={{ accentColor: "var(--white)" }}
                  />
                </td>
                <td>
                  <div className="file-cell">
                    <div
                      className={`file-icon ${
                        extClass[s.ext] ?? "file-icon-pdf"
                      }`}
                    >
                      {s.ext}
                    </div>
                    <div>
                      <div className="file-name">{s.title}</div>
                      <div className="file-size">{s.size}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className="badge badge-pending"
                    style={{ fontSize: 10 }}
                  >
                    {s.course}
                  </span>
                </td>
                <td style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {s.type}
                </td>
                <td>
                  <div className="user-cell">
                    <div
                      className="user-avatar"
                      style={{ width: 28, height: 28, fontSize: 10 }}
                    >
                      {s.uploader
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .replace(/[^A-Za-z]/g, "")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <div className="user-name">{s.uploader}</div>
                      <div className="user-email">{s.role}</div>
                    </div>
                  </div>
                </td>
                <td
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {s.submitted}
                </td>
                <td>
                  <span className={`badge badge-${s.status}`}>
                    {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                  </span>
                </td>
                <td>
                  <div className="action-btns">
                    <button className="action-btn" title="View">
                      <Eye size={12} />
                    </button>
                    {s.status === "pending" && (
                      <>
                        <button className="action-btn" title="Approve">
                          <CheckCircle size={12} />
                        </button>
                        <button className="action-btn" title="Reject">
                          <XCircle size={12} />
                        </button>
                      </>
                    )}
                    <button className="action-btn" title="More">
                      <MoreVertical size={12} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination">
          <span className="pagination-info">Showing 1–10 of 1,284</span>
          <div className="pagination-pages">
            <button className="page-btn" disabled>
              ‹
            </button>
            {[1, 2, 3, 4, 5].map((p) => (
              <button key={p} className={`page-btn${p === 1 ? " active" : ""}`}>
                {p}
              </button>
            ))}
            <span style={{ color: "var(--text-muted)", fontSize: 12 }}>…</span>
            <button className="page-btn">129</button>
            <button className="page-btn">›</button>
          </div>
          <div
            style={{
              fontSize: 12,
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            Go to page
            <input
              defaultValue="1"
              style={{
                width: 44,
                padding: "3px 6px",
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                color: "var(--text-primary)",
                fontSize: 12,
                fontFamily: "var(--font-mono)",
                outline: "none",
                textAlign: "center",
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
