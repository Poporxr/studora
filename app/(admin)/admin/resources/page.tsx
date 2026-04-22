import "@/app/(admin)/admin.css";
import {
  Eye,
  Pencil,
  MoreVertical,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Clock,
  XCircle,
} from "lucide-react";

const stats = [
  { label: "Total Resources", value: "8,459", delta: "+2.8%", up: true },
  { label: "Approved", value: "7,982", delta: "94.4%", up: true },
  { label: "Pending Review", value: "142", delta: "↓1.7%", up: false },
  { label: "Rejected", value: "335", delta: "+3.9%", up: false },
  { label: "Total Downloads", value: "248,921", delta: "this month", up: true },
];

const resources = [
  {
    name: "Data Structures Lecture Notes.pdf",
    size: "2.4 MB",
    ext: "PDF",
    course: "CSC 203",
    uploader: "John Doe",
    role: "CS Student",
    time: "2 hours ago",
    downloads: 1247,
    status: "pending",
  },
  {
    name: "MAT 201 Past Questions 2019-2023.docx",
    size: "5.1 MB",
    ext: "DOCX",
    course: "MAT 201",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    time: "5 hours ago",
    downloads: 3892,
    status: "approved",
  },
  {
    name: "Physics Lab Manual.zip",
    size: "12.8 MB",
    ext: "ZIP",
    course: "PHY 101",
    uploader: "Michael Chen",
    role: "Physics",
    time: "Yesterday",
    downloads: 856,
    status: "approved",
  },
  {
    name: "Introduction to Algorithms.pptx",
    size: "8.3 MB",
    ext: "PPTX",
    course: "CSC 203",
    uploader: "Emily Davis",
    role: "Computer Science",
    time: "2 days ago",
    downloads: 2104,
    status: "rejected",
  },
  {
    name: "Chemistry Formulas Sheet.pdf",
    size: "1.2 MB",
    ext: "PDF",
    course: "CHM 101",
    uploader: "Alex Thompson",
    role: "Chemistry",
    time: "3 days ago",
    downloads: 1563,
    status: "approved",
  },
  {
    name: "CSC 203 Assignment 2 Solution.docx",
    size: "3.7 MB",
    ext: "DOCX",
    course: "CSC 203",
    uploader: "Lisa Wang",
    role: "Teaching Assistant",
    time: "Mar 28, 2024",
    downloads: 4221,
    status: "approved",
  },
];

const extClass: Record<string, string> = {
  PDF: "file-icon-pdf",
  DOCX: "file-icon-docx",
  ZIP: "file-icon-zip",
  PPTX: "file-icon-pptx",
};

export default function AdminResources() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Resources</h1>
          <p className="page-subtitle">
            Manage and moderate all learning resources on the platform.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <Download size={14} /> Export Report
          </button>
          <button className="btn btn-primary">
            <Upload size={14} /> Upload Resource
          </button>
        </div>
      </div>

      <div
        className="stats-grid"
        style={{ gridTemplateColumns: "repeat(5, 1fr)" }}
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

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 0 }}>
          <div className="filters-row">
            <div className="filter-search">
              <Eye size={13} style={{ color: "var(--text-muted)" }} />
              <input placeholder="Search resources..." />
            </div>
            <select className="filter-select">
              <option>All Courses</option>
            </select>
            <select className="filter-select">
              <option>All Types</option>
            </select>
            <select className="filter-select">
              <option>All Status</option>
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
            Showing 1 – 10 of 8,459 resources
            <span style={{ marginLeft: "auto", float: "right" }}>
              Sort by:{" "}
              <strong style={{ color: "var(--text-secondary)" }}>
                Latest Uploaded
              </strong>
            </span>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Resource</th>
              <th>Course</th>
              <th>Uploaded By</th>
              <th>Uploaded</th>
              <th>Downloads</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {resources.map((r) => (
              <tr key={r.name}>
                <td>
                  <div className="file-cell">
                    <div
                      className={`file-icon ${
                        extClass[r.ext] ?? "file-icon-pdf"
                      }`}
                    >
                      {r.ext}
                    </div>
                    <div>
                      <div className="file-name">{r.name}</div>
                      <div className="file-size">{r.size}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className="badge badge-pending"
                    style={{ fontSize: 10 }}
                  >
                    {r.course}
                  </span>
                </td>
                <td>
                  <div className="user-cell">
                    <div className="user-avatar">
                      {r.uploader
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="user-name">{r.uploader}</div>
                      <div className="user-email">{r.role}</div>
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
                  {r.time}
                </td>
                <td style={{ fontSize: 13, fontFamily: "var(--font-mono)" }}>
                  {r.downloads.toLocaleString()}
                </td>
                <td>
                  <span className={`badge badge-${r.status}`}>
                    {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                  </span>
                </td>
                <td>
                  <div className="action-btns">
                    <button className="action-btn" title="View">
                      <Eye size={13} />
                    </button>
                    <button className="action-btn" title="Edit">
                      <Pencil size={13} />
                    </button>
                    <button className="action-btn" title="More">
                      <MoreVertical size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination">
          <span className="pagination-info">Showing 1–10 of 8,459</span>
          <div className="pagination-pages">
            <button className="page-btn" disabled>
              ‹
            </button>
            <button className="page-btn active">1</button>
            <button className="page-btn">2</button>
            <button className="page-btn">3</button>
            <button className="page-btn">4</button>
            <button className="page-btn">5</button>
            <span style={{ color: "var(--text-muted)", fontSize: 12 }}>…</span>
            <button className="page-btn">846</button>
            <button className="page-btn">›</button>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            Go to page{" "}
            <input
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
              defaultValue="1"
            />
          </div>
        </div>
      </div>
    </>
  );
}
