import "@/app/(admin)/admin.css";
import Link from "next/link";
import {
  Users,
  BookOpen,
  Cpu,
  Crown,
  ClipboardList,
  Upload,
  Eye,
  Megaphone,
  UserCog,
  Wrench,
  BarChart2,
  Database,
  BrainCircuit,
  HardDrive,
  CreditCard,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

const stats = [
  {
    label: "Total Users",
    value: "24,892",
    delta: "+4.2%",
    up: true,
    sub: "vs last month",
    icon: Users,
  },
  {
    label: "Resources",
    value: "8,459",
    delta: "+2.8%",
    up: true,
    sub: "vs last month",
    icon: BookOpen,
  },
  {
    label: "AI Tool Usage",
    value: "12,847",
    delta: "+12.5%",
    up: true,
    sub: "this week",
    icon: Cpu,
  },
  {
    label: "Premium Users",
    value: "3,721",
    delta: "+6.1%",
    up: true,
    sub: "vs last month",
    icon: Crown,
  },
  {
    label: "Pending Reviews",
    value: "142",
    delta: "↓3.4%",
    up: false,
    sub: "needs attention",
    icon: ClipboardList,
  },
];

const quickActions = [
  { label: "Upload Resource", icon: Upload, href: "/admin/resources" },
  { label: "Review Submissions", icon: Eye, href: "/admin/submissions" },
  { label: "Create Announcement", icon: Megaphone, href: "/admin/posts" },
  { label: "Manage Users", icon: UserCog, href: "/admin/users" },
  { label: "Configure Tools", icon: Wrench, href: "/admin/tools" },
  { label: "View Analytics", icon: BarChart2, href: "/admin/analytics" },
];

const recentSubmissions = [
  {
    title: "Data Structures Lecture Notes.pdf",
    user: "John Doe",
    role: "CS Student",
    type: "Lecture Notes",
    time: "2 hours ago",
    status: "pending",
  },
  {
    title: "MAT 201 Past Questions.zip",
    user: "Sarah Johnson",
    role: "Mathematics",
    type: "Past Questions",
    time: "5 hours ago",
    status: "pending",
  },
  {
    title: "Physics Lab Manual 2024.pdf",
    user: "Michael Chen",
    role: "Physics",
    type: "Lab Manual",
    time: "Yesterday",
    status: "approved",
  },
  {
    title: "CSC 203 Assignment 2 Solution.docx",
    user: "Emily Davis",
    role: "Computer Science",
    type: "Assignment",
    time: "2 days ago",
    status: "approved",
  },
  {
    title: "Chemistry Formulas Sheet.pdf",
    user: "Alex Thompson",
    role: "Chemistry",
    type: "Study Guide",
    time: "3 days ago",
    status: "rejected",
  },
];

const systemStatus = [
  {
    name: "Database",
    sub: "Response time: 24ms",
    status: "Healthy",
    icon: Database,
  },
  {
    name: "AI Services",
    sub: "OpenAI API: Operational",
    status: "Healthy",
    icon: BrainCircuit,
  },
  {
    name: "File Storage",
    sub: "Usage: 68% of 1TB",
    status: "Healthy",
    icon: HardDrive,
  },
  {
    name: "Payment Gateway",
    sub: "Last transaction: 2 min ago",
    status: "Healthy",
    icon: CreditCard,
  },
];

export default function AdminDashboard() {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 600 }}>
            Welcome back, Admin! 👋
          </h1>
          <p className="page-subtitle">
            Here&apos;s what&apos;s happening with your campus platform today.
          </p>
        </div>
        <span
          style={{
            fontSize: 13,
            color: "var(--text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          {dateStr}
        </span>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-icon">
              <s.icon size={16} />
            </div>
            <div>
              <div className="stat-card-label">{s.label}</div>
              <div className="stat-card-value">{s.value}</div>
              <div className="stat-card-delta">
                {s.up ? (
                  <TrendingUp size={11} className="delta-up" />
                ) : (
                  <TrendingDown size={11} className="delta-down" />
                )}
                <span className={s.up ? "delta-up" : "delta-down"}>
                  {s.delta}
                </span>
                <span className="stat-card-sub">&nbsp;{s.sub}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart + Quick Actions */}
      <div className="three-col" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Platform Activity</div>
              <div className="card-sub">
                User registrations and tool usage over the last 7 days
              </div>
            </div>
            <select
              className="filter-select"
              style={{ minWidth: 120, fontSize: 12 }}
            >
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
              <option>Last 90 Days</option>
            </select>
          </div>
          <div className="card-body">
            <div className="chart-placeholder" style={{ height: 180 }}>
              <BarChart2 size={24} style={{ opacity: 0.3 }} />
              <span style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>
                Connect a chart library (e.g. recharts) to render activity
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Quick Actions</div>
              <div className="card-sub">Frequently used admin tasks</div>
            </div>
            <Link href="/admin/dashboard" className="text-link">
              View All <ArrowRight size={11} />
            </Link>
          </div>
          <div className="card-body">
            <div className="quick-actions-grid">
              {quickActions.map((a) => (
                <Link
                  href={a.href}
                  key={a.label}
                  className="quick-action-btn"
                  style={{ textDecoration: "none" }}
                >
                  <div className="quick-action-icon">
                    <a.icon size={16} />
                  </div>
                  <span className="quick-action-label">{a.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Submissions + System Status */}
      <div className="three-col">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Recent Submissions</div>
              <div className="card-sub">
                Latest resource submissions awaiting review
              </div>
            </div>
            <Link href="/admin/submissions" className="text-link">
              View All <ArrowRight size={11} />
            </Link>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Uploaded By</th>
                <th>Type</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentSubmissions.map((r) => (
                <tr key={r.title}>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{r.title}</td>
                  <td>
                    <div className="user-name" style={{ fontSize: 12 }}>
                      {r.user}
                    </div>
                    <div className="user-email">{r.role}</div>
                  </td>
                  <td>
                    <span className="badge badge-pending">{r.type}</span>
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
                  <td>
                    <span className={`badge badge-${r.status}`}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">System Status</div>
            </div>
            <span className="online-indicator">All Systems Operational</span>
          </div>
          <div className="card-body">
            <div className="status-list">
              {systemStatus.map((s) => (
                <div className="status-item" key={s.name}>
                  <div className="status-item-icon">
                    <s.icon size={15} />
                  </div>
                  <div className="status-item-info">
                    <div className="status-item-name">{s.name}</div>
                    <div className="status-item-sub">{s.sub}</div>
                  </div>
                  <span className="status-badge">{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
