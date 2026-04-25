import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Copy,
  Ellipsis,
  Eye,
  FileText,
  IdCard,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type UserRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  roleTone: string;
  faculty: string;
  department: string;
  course: string;
  level: string;
  matricNo: string;
  joined: string;
  lastActive: string;
  lastLogin: string;
  status: string;
  statusTone: string;
  avatarTone: string;
  about: string;
  skills: string[];
  stats: Array<{
    label: string;
    value: string;
    delta: string;
    icon: LucideIcon;
    tone: string;
  }>;
  activity: Array<{
    title: string;
    meta: string;
    time: string;
    icon: LucideIcon;
    tone: string;
  }>;
  resources: Array<{
    title: string;
    type: string;
    date: string;
  }>;
};

const users: Record<string, UserRecord> = {
  "usr-200": {
    id: "USR-200",
    name: "Dominic Okafor",
    email: "dominic.okafor@student.edu.ng",
    phone: "+234 801 234 5678",
    role: "Student",
    roleTone: "border-violet-500/20 bg-violet-500/15 text-violet-200",
    faculty: "Computer Science",
    department: "Computer Science",
    course: "CSC 203",
    level: "200 Level",
    matricNo: "23/CSC/1001",
    joined: "Apr 28, 2024",
    lastActive: "Active now",
    lastLogin: "May 21, 2024, 10:42 AM",
    status: "Active",
    statusTone: "border-emerald-500/20 bg-emerald-500/15 text-emerald-200",
    avatarTone: "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-950",
    about:
      "Computer Science student passionate about software development, problem solving, and building impactful solutions.",
    skills: ["Python", "Web Development", "Data Structures", "UI/UX Design"],
    stats: [
      {
        label: "Resources",
        value: "48",
        delta: "+12%",
        icon: BookOpen,
        tone: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Submissions",
        value: "12",
        delta: "+8%",
        icon: FileText,
        tone: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Posts",
        value: "5",
        delta: "+25%",
        icon: BriefcaseBusiness,
        tone: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
    ],
    activity: [
      {
        title: "Viewed resource",
        meta: "Data Structures and Algorithms.pdf",
        time: "2 hours ago",
        icon: BookOpen,
        tone: "bg-violet-500/15 text-violet-300",
      },
      {
        title: "Submitted assignment",
        meta: "CSC 203 - Assignment 2",
        time: "1 day ago",
        icon: FileText,
        tone: "bg-amber-500/15 text-amber-300",
      },
      {
        title: "Created post",
        meta: "Tips for surviving CSC 203",
        time: "2 days ago",
        icon: BriefcaseBusiness,
        tone: "bg-blue-500/15 text-blue-300",
      },
      {
        title: "Logged in",
        meta: "Web login",
        time: "3 days ago",
        icon: CheckCircle2,
        tone: "bg-emerald-500/15 text-emerald-300",
      },
    ],
    resources: [
      {
        title: "Algorithm Design Notes.pdf",
        type: "PDF Document",
        date: "May 20, 2024",
      },
      {
        title: "Database Systems Notes.pdf",
        type: "PDF Document",
        date: "May 18, 2024",
      },
      {
        title: "Web Development Guide.pdf",
        type: "PDF Document",
        date: "May 15, 2024",
      },
      {
        title: "Python Programming Basics.pdf",
        type: "PDF Document",
        date: "May 12, 2024",
      },
    ],
  },
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[18px] border border-[#1b2540] bg-[linear-gradient(180deg,rgba(13,19,38,0.94)_0%,rgba(8,13,28,0.98)_100%)] shadow-[0_18px_45px_rgba(0,0,0,0.22)] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {Icon ? (
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#26314f] bg-[#0b1120] text-slate-300">
            <Icon size={15} />
          </span>
        ) : null}
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

function ContactRow({
  icon: Icon,
  value,
}: {
  icon: LucideIcon;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <Icon className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
        <p className="truncate text-[13px] text-slate-300">{value}</p>
      </div>

      <button
        type="button"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-slate-500 transition hover:bg-[#10172a] hover:text-violet-300"
      >
        <Copy size={13} />
      </button>
    </div>
  );
}

export default async function AdminSingleUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = users[id.toLowerCase()] ?? users["usr-200"];

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      {/* Breadcrumb */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-2 text-[13px] text-slate-400">
          <Link
            href="/admin/users"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#26314f] bg-[#0b1120] text-slate-200 transition hover:border-violet-500/30 hover:bg-[#10172a]"
          >
            <ArrowLeft size={15} />
          </Link>
          <span className="hidden sm:inline">Users</span>
          <span className="hidden text-slate-600 sm:inline">/</span>
          <span className="truncate font-medium text-slate-100">{user.name}</span>
        </div>

        <button className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#26314f] bg-[#0b1120] px-3.5 text-[13px] font-medium text-slate-100 transition hover:border-violet-500/30 hover:bg-[#10172a]">
          <Ellipsis size={15} />
          Actions
        </button>
      </div>

      {/* Hero + compact KPI cards */}
      <Panel className="overflow-hidden p-5 lg:p-6">
        <div className="absolute pointer-events-none" />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="relative shrink-0">
              <div
                className={`flex h-[104px] w-[104px] items-center justify-center rounded-full text-[26px] font-semibold ring-4 ring-[#111a31] ${user.avatarTone}`}
              >
                {getInitials(user.name)}
              </div>
              <span className="absolute bottom-3 right-1 h-4 w-4 rounded-full border-[3px] border-[#0d1326] bg-emerald-400" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-[25px] font-semibold tracking-[-0.045em] text-slate-50">
                  {user.name}
                </h1>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${user.roleTone}`}
                >
                  {user.role}
                </span>
              </div>

              <p className="mt-2 text-[13px] text-slate-400">
                {user.faculty}
                <span className="px-2 text-slate-600">•</span>
                {user.course}
              </p>

              <span
                className={`mt-3 inline-flex rounded-full border px-3 py-1 text-[11px] font-medium ${user.statusTone}`}
              >
                {user.status}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:flex-1 lg:grid-cols-3">
            {user.stats.map((stat) => (
              <article
                key={stat.label}
                className="relative flex flex-col justify-between rounded-[14px] border border-[#1c2740] 
      bg-[linear-gradient(180deg,#0f1629_0%,#0a1022_100%)] 
      px-4 py-3.5 transition-all duration-200 
      hover:-translate-y-[1px] hover:border-[#2a3a5f]"
              >
                {/* Top Row */}
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-slate-500">
                    {stat.label}
                  </p>

                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-[8px] border opacity-80 ${stat.tone}`}
                  >
                    <stat.icon className="h-3.5 w-3.5" strokeWidth={2} />
                  </div>
                </div>

                {/* Value */}
                <div className="mt-2 flex items-end justify-between gap-3">
                  <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-slate-50">
                    {stat.value}
                  </p>

                  {/* Delta */}
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="opacity-80"
                    >
                      <path d="M10 3l6 6h-4v8H8V9H4l6-6z" />
                    </svg>
                    {stat.delta}
                  </span>
                </div>

                {/* subtle bottom glow */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/30 to-transparent opacity-40" />
              </article>
            ))}
          </div>
        </div>
      </Panel>

      {/* Main content */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <Panel className="p-5">
            <SectionTitle icon={Mail} title="Contact Information" />

            <div className="mt-4 border-t border-[#1a2238] pt-2">
              <ContactRow icon={Mail} value={user.email} />
              <ContactRow icon={Phone} value={user.phone} />
              <ContactRow icon={IdCard} value={user.matricNo} />
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle icon={UserRound} title="Account Information" />

            <div className="mt-5 space-y-3 text-[13px]">
              {[
                ["Role", user.role, user.roleTone],
                ["Status", user.status, user.statusTone],
                ["Joined", user.joined, ""],
                ["Last Active", user.lastActive, ""],
                ["Last Login", user.lastLogin, ""],
              ].map(([label, value, tone]) => (
                <div
                  key={label}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="text-slate-500">{label}</span>
                  {tone ? (
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-medium ${tone}`}
                    >
                      {value}
                    </span>
                  ) : (
                    <span className="text-slate-300 sm:text-right">{value}</span>
                  )}
                </div>
              ))}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="text-slate-500">Password</span>
                <span className="inline-flex items-center gap-2 text-slate-300">
                  ••••••••
                  <Eye size={14} className="text-slate-500" />
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] bg-violet-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_rgba(124,58,237,0.22)] transition hover:bg-violet-500">
                Edit User
              </button>
              <button className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] border border-rose-500/25 bg-rose-500/8 px-4 text-[13px] font-semibold text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-500/12">
                Suspend User
              </button>
            </div>
          </Panel>
        </div>

        <Panel className="overflow-hidden p-5 lg:col-span-8">
          <div className="flex items-start justify-between gap-4">
            <SectionTitle icon={UserRound} title="About Student" />

            <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200">
              Academic Profile
            </span>
          </div>

          <div className="mt-5 rounded-[14px] border border-[#1a2238] bg-[#0b1120]/65 p-4">
            <p className="max-w-3xl text-[14px] leading-7 text-slate-300">
              {user.about}
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["Faculty", user.faculty],
              ["Department", user.department],
              ["Level", user.level],
              ["Matric Number", user.matricNo],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-[14px] border border-[#1a2238] bg-[linear-gradient(180deg,#0c1326_0%,#091021_100%)] px-4 py-3"
              >
                <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  {label}
                </p>
                <p className="mt-1.5 truncate text-[13px] font-medium text-slate-100">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-[14px] border border-[#1a2238] bg-[#0b1120]/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[13px] font-semibold text-slate-100">
                Skills & Interests
              </h3>

              <span className="text-[11px] text-slate-500">
                {user.skills.length} listed
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {user.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-full border border-[#26314f] bg-[#10172a] px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-violet-500/30 hover:text-violet-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </Panel>

      </section>

      {/* Resources */}
      <Panel className="p-5">
        <SectionTitle
          title="Recently Accessed Resources"
          action={
            <button className="text-[12px] font-medium text-violet-300 transition hover:text-violet-200">
              View all
            </button>
          }
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {user.resources.map((resource) => (
            <article
              key={resource.title}
              className="rounded-[14px] border border-[#1a2238] bg-[#0b1120] p-3.5 transition hover:border-violet-500/25"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-rose-500/12 text-rose-300">
                  <FileText className="h-4 w-4" strokeWidth={2} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-slate-100">
                    {resource.title}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{resource.type}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {resource.date}
                  </p>
                </div>

                <button className="shrink-0 text-slate-500 transition hover:text-slate-300">
                  <Ellipsis size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
