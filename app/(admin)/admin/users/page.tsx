import "@/app/(admin)/admin.css";
import {
  Eye,
  Pencil,
  MoreVertical,
  Download,
  Plus,
  Users,
  GraduationCap,
  BookOpen,
  Crown,
  UserX,
} from "lucide-react";

const stats = [
  {
    label: "Total Users",
    value: "24,892",
    delta: "+4.2%",
    up: true,
    icon: Users,
  },
  {
    label: "Students",
    value: "23,719",
    delta: "95.3%",
    up: true,
    icon: GraduationCap,
  },
  {
    label: "Lecturers",
    value: "1,023",
    delta: "4.1%",
    up: true,
    icon: BookOpen,
  },
  { label: "Admins", value: "150", delta: "0.6%", up: true, icon: Crown },
  { label: "Suspended", value: "87", delta: "↓2.3%", up: false, icon: UserX },
];

const users = [
  {
    name: "Dominic Okafor",
    email: "dominic.okafor@student.edu.ng",
    role: "Student",
    faculty: "Computer Science",
    course: "CSC 203",
    joined: "Apr 28, 2024",
    lastActive: "Active now",
    status: "active",
  },
  {
    name: "Sarah Johnson",
    email: "sjohnson@student.edu.ng",
    role: "Student",
    faculty: "Mathematics",
    course: "MAT 201",
    joined: "Apr 27, 2024",
    lastActive: "2 hours ago",
    status: "active",
  },
  {
    name: "Dr. Michael Chen",
    email: "m.chen@university.edu.ng",
    role: "Lecturer",
    faculty: "Physics",
    course: "PHY 101",
    joined: "Mar 15, 2023",
    lastActive: "1 day ago",
    status: "active",
  },
  {
    name: "Emily Davis",
    email: "edavis@student.edu.ng",
    role: "Student",
    faculty: "Computer Science",
    course: "CSC 203",
    joined: "Apr 26, 2024",
    lastActive: "3 days ago",
    status: "active",
  },
  {
    name: "Prof. Alex Thompson",
    email: "a.thompson@university.edu.ng",
    role: "Lecturer",
    faculty: "Chemistry",
    course: "CHM 101",
    joined: "Jan 10, 2023",
    lastActive: "5 hours ago",
    status: "active",
  },
  {
    name: "Lisa Wang",
    email: "lisa.wang@university.edu.ng",
    role: "Teaching Assistant",
    faculty: "Mathematics",
    course: "MAT 201",
    joined: "Feb 14, 2024",
    lastActive: "2 days ago",
    status: "active",
  },
  {
    name: "James Wilson",
    email: "james.wilson@student.edu.ng",
    role: "Student",
    faculty: "Civil Engineering",
    course: "CIV 301",
    joined: "Apr 22, 2024",
    lastActive: "1 week ago",
    status: "suspended",
  },
  {
    name: "Dr. Fatima Ali",
    email: "f.ali@university.edu.ng",
    role: "Lecturer",
    faculty: "Biology",
    course: "BIO 201",
    joined: "Sep 05, 2022",
    lastActive: "4 hours ago",
    status: "active",
  },
  {
    name: "Nathan Okeke",
    email: "nathan.okeke@student.edu.ng",
    role: "Student",
    faculty: "Computer Science",
    course: "CSC 101",
    joined: "Apr 29, 2024",
    lastActive: "Never logged in",
    status: "inactive",
  },
];

const roleClass: Record<string, string> = {
  Student: "badge-student",
  Lecturer: "badge-lecturer",
  "Teaching Assistant": "badge-ta",
};

export default function AdminUsers() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">
            Manage and monitor all platform users.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary">
            <Download size={14} /> Export Users
          </button>
          <button className="btn btn-primary">
            <Plus size={14} /> Add User
          </button>
        </div>
      </div>

      <div
        className="stats-grid"
        style={{ gridTemplateColumns: "repeat(5, 1fr)" }}
      >
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-icon">
              <s.icon size={16} />
            </div>
            <div className="stat-card-label">{s.label}</div>
            <div className="stat-card-value">{s.value}</div>
            <div className="stat-card-delta">
              <span
                style={{ color: s.up ? "var(--gray-300)" : "var(--gray-500)" }}
              >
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
              <input placeholder="Search users..." />
            </div>
            <select className="filter-select">
              <option>All Roles</option>
              <option>Student</option>
              <option>Lecturer</option>
              <option>Admin</option>
            </select>
            <select className="filter-select">
              <option>All Status</option>
              <option>Active</option>
              <option>Suspended</option>
              <option>Inactive</option>
            </select>
            <select className="filter-select">
              <option>All Faculties</option>
              <option>Computer Science</option>
              <option>Mathematics</option>
              <option>Physics</option>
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
            Showing 1 – 10 of 24,892 users
            <span style={{ marginLeft: "auto", float: "right" }}>
              Sort by:{" "}
              <strong style={{ color: "var(--text-secondary)" }}>
                Recently Joined
              </strong>
            </span>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Faculty</th>
              <th>Joined</th>
              <th>Last Active</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.email}>
                <td>
                  <div className="user-cell">
                    <div className="user-avatar">
                      {u.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .replace(/[^A-Z]/g, "")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <div className="user-name">{u.name}</div>
                      <div className="user-email">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className={`badge badge-role ${
                      roleClass[u.role] ?? "badge-student"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td>
                  <div style={{ fontSize: 12 }}>{u.faculty}</div>
                  <div className="user-email">{u.course}</div>
                </td>
                <td
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {u.joined}
                </td>
                <td>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <span
                      className={`dot ${
                        u.status === "active"
                          ? "dot-online"
                          : u.status === "suspended"
                          ? "dot-warn"
                          : "dot-offline"
                      }`}
                    />
                    <span
                      style={{
                        fontSize: 12,
                        fontFamily: "var(--font-mono)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {u.lastActive}
                    </span>
                  </div>
                </td>
                <td>
                  <span className={`badge badge-${u.status}`}>
                    {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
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
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <select
              style={{
                padding: "4px 8px",
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                color: "var(--text-secondary)",
                fontSize: 12,
                fontFamily: "var(--font-mono)",
                outline: "none",
              }}
            >
              <option>10</option>
              <option>25</option>
              <option>50</option>
            </select>
            <span className="pagination-info">per page</span>
          </div>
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
            <button className="page-btn">2,489</button>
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
