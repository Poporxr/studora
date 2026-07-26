import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  IdCard,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  UserRole,
  UserStatus,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { isUserApprovedVerified } from "@/lib/user-verifications";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminUserActions } from "../../_components/users/AdminUserActions";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return name || user.username || user.email;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getRoleTone(role: UserRole) {
  if (role === UserRole.ADMIN) {
    return "border-blue-500/20 bg-blue-500/15 text-blue-200";
  }

  return "border-violet-500/20 bg-violet-500/15 text-violet-200";
}

function getStatusTone(status: UserStatus) {
  if (status === UserStatus.ACTIVE) {
    return "border-emerald-500/20 bg-emerald-500/15 text-emerald-200";
  }

  if (status === UserStatus.SUSPENDED) {
    return "border-rose-500/20 bg-rose-500/15 text-rose-200";
  }

  return "border-slate-500/20 bg-slate-500/10 text-slate-300";
}

function getAvatarTone(role: UserRole) {
  if (role === UserRole.ADMIN) {
    return "bg-[linear-gradient(135deg,#dbeafe,#93c5fd)] text-slate-950";
  }

  return "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-950";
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
        aria-label={`Copy ${value}`}
      >
        <Copy size={13} />
      </button>
    </div>
  );
}

async function getAdminUserDetailData(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: {
      studentProfile: {
        select: {
          bio: true,
          department: { select: { name: true } },
          faculty: { select: { name: true } },
          level: { select: { name: true } },
          matricNumber: true,
          status: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  const [
    authoredResources,
    submissions,
    blogPosts,
    downloads,
    views,
    recentAuthoredResources,
    recentDownloads,
  ] = await Promise.all([
    prisma.resource.count({ where: { authorId: user.id, deletedAt: null } }),
    prisma.resourceSubmission.count({
      where: { submitterId: user.id, deletedAt: null },
    }),
    prisma.blogPost.count({ where: { authorId: user.id, deletedAt: null } }),
    prisma.resourceDownload.count({ where: { userId: user.id } }),
    prisma.resourceView.count({ where: { userId: user.id } }),
    prisma.resource.findMany({
      where: { authorId: user.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { createdAt: true, title: true, type: true },
    }),
    prisma.resourceDownload.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        createdAt: true,
        resource: { select: { title: true, type: true } },
      },
    }),
  ]);

  const name = formatUserName(user);
  const faculty = user.studentProfile?.faculty?.name ?? "Unassigned";
  const department = user.studentProfile?.department?.name ?? "Unassigned";
  const level = user.studentProfile?.level?.name ?? "Unassigned";
  const matricNo = user.studentProfile?.matricNumber ?? "N/A";
  const [studentVerified, profileImageUrls] = await Promise.all([
    isUserApprovedVerified(user.id),
    getLatestProfileImageUrls([user.id]),
  ]);
  const about =
    user.studentProfile?.bio ??
    (user.role === UserRole.ADMIN
      ? "This admin account is used to manage Studora operations and platform data."
      : "No student bio has been added yet.");
  const recentResources =
    recentAuthoredResources.length > 0
      ? recentAuthoredResources.map((resource) => ({
          date: dateFormatter.format(resource.createdAt),
          title: resource.title,
          type: resource.type ? formatEnumLabel(resource.type) : "Post",
        }))
      : recentDownloads.map((download) => ({
          date: dateFormatter.format(download.createdAt),
          title: download.resource.title,
          type: download.resource.type ? formatEnumLabel(download.resource.type) : "Post",
        }));

  return {
    about,
    avatarTone: getAvatarTone(user.role),
    canVerifyStudent: user.role === UserRole.STUDENT && Boolean(user.studentProfile),
    course: department,
    department,
    email: user.email,
    faculty,
    id: user.id,
    imageUrl: getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    }),
    joined: dateFormatter.format(user.createdAt),
    lastActive: user.lastSignInAt
      ? dateTimeFormatter.format(user.lastSignInAt)
      : "Never signed in",
    lastLogin: user.lastSignInAt
      ? dateTimeFormatter.format(user.lastSignInAt)
      : "Never signed in",
    level,
    matricNo,
    name,
    phone: user.phone ?? "No phone number",
    resources: recentResources,
    role: formatEnumLabel(user.role),
    roleTone: getRoleTone(user.role),
    skills: [
      user.role === UserRole.ADMIN ? "Administration" : "Student",
      faculty,
      department,
      level,
    ].filter((item) => item !== "Unassigned"),
    stats: [
      {
        label: "Resources",
        value: formatNumber(authoredResources),
        delta: "authored",
        icon: BookOpen,
        tone: "bg-violet-500/10 border-violet-500/20 text-violet-300",
      },
      {
        label: "Submissions",
        value: formatNumber(submissions),
        delta: "uploaded",
        icon: FileText,
        tone: "bg-amber-500/10 border-amber-500/20 text-amber-300",
      },
      {
        label: "Posts",
        value: formatNumber(blogPosts),
        delta: "created",
        icon: BriefcaseBusiness,
        tone: "bg-blue-500/10 border-blue-500/20 text-blue-300",
      },
    ],
    status: formatEnumLabel(user.status),
    statusValue: user.status,
    statusTone: getStatusTone(user.status),
    studentVerified,
    verificationStatus: studentVerified ? "Verified" : "Not verified",
    studentStatus: user.studentProfile?.status
      ? formatEnumLabel(user.studentProfile.status)
      : "No student profile",
    usageStats: [
      {
        label: "Downloads",
        value: formatNumber(downloads),
        delta: "resource activity",
        icon: Download,
        tone: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
      },
      {
        label: "Views",
        value: formatNumber(views),
        delta: "resource activity",
        icon: Eye,
        tone: "bg-sky-500/10 border-sky-500/20 text-sky-300",
      },
      {
        label: "Account",
        value: user.emailVerified ? "Verified" : "Unverified",
        delta: "email status",
        icon: CheckCircle2,
        tone: user.emailVerified
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
          : "bg-slate-500/10 border-slate-500/20 text-slate-300",
      },
    ],
  };
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getAdminUserDetailData(id);

  if (!user) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-2 text-[13px] text-slate-400">
          <AdminBackButton
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#26314f] bg-[#0b1120] text-slate-200 transition hover:border-violet-500/30 hover:bg-[#10172a]"
            iconClassName=""
            iconSize={15}
          >
          </AdminBackButton>
          <span className="hidden sm:inline">Users</span>
          <span className="hidden text-slate-600 sm:inline">/</span>
          <span className="truncate font-medium text-slate-100">{user.name}</span>
        </div>

        <AdminUserActions
          canVerifyStudent={user.canVerifyStudent}
          layout="dropdown"
          studentVerified={user.studentVerified}
          userId={user.id}
          userName={user.name}
          userStatus={user.statusValue}
        />
      </div>

      <Panel className="overflow-hidden p-5 lg:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <div className="relative shrink-0">
              {user.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt={`${user.name} profile image`}
                  width={104}
                  height={104}
                  className="h-[104px] w-[104px] rounded-full object-cover ring-4 ring-[#111a31]"
                  unoptimized
                />
              ) : (
                <div
                  className={`flex h-[104px] w-[104px] items-center justify-center rounded-full text-[26px] font-semibold ring-4 ring-[#111a31] ${user.avatarTone}`}
                >
                  {getInitials(user.name)}
                </div>
              )}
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
                {user.studentVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={2.4} />
                    Verified
                  </span>
                ) : null}
              </div>

              <p className="mt-2 text-[13px] text-slate-400">
                {user.faculty}
                <span className="px-2 text-slate-600">/</span>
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
                className="relative flex flex-col justify-between rounded-[14px] border border-[#1c2740] bg-[linear-gradient(180deg,#0f1629_0%,#0a1022_100%)] px-4 py-3.5 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#2a3a5f]"
              >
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

                <div className="mt-2 flex items-end justify-between gap-3">
                  <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-slate-50">
                    {stat.value}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                    {stat.delta}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </Panel>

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
                ["Student Status", user.studentStatus, ""],
                [
                  "Verification",
                  user.verificationStatus,
                  user.studentVerified
                    ? "border-emerald-500/20 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-500/20 bg-slate-500/10 text-slate-300",
                ],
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
            </div>

            <AdminUserActions
              canVerifyStudent={user.canVerifyStudent}
              studentVerified={user.studentVerified}
              userId={user.id}
              userName={user.name}
              userStatus={user.statusValue}
            />
          </Panel>
        </div>

        <Panel className="overflow-hidden p-5 lg:col-span-8">
          <div className="flex items-start justify-between gap-4">
            <SectionTitle icon={UserRound} title="Profile" />

            <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200">
              {user.role} Profile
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

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {user.usageStats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-[14px] border border-[#1a2238] bg-[#0b1120]/60 px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                    {stat.label}
                  </p>
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-[8px] border ${stat.tone}`}
                  >
                    <stat.icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-[18px] font-semibold text-slate-50">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{stat.delta}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-[14px] border border-[#1a2238] bg-[#0b1120]/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[13px] font-semibold text-slate-100">
                Profile Tags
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

      <Panel className="p-5">
        <SectionTitle
          title="Recent Resources"
          action={
            <Link
              href="/admin/resources"
              className="text-[12px] font-medium text-violet-300 transition hover:text-violet-200"
            >
              View all
            </Link>
          }
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {user.resources.length > 0 ? (
            user.resources.map((resource) => (
              <article
                key={`${resource.title}-${resource.date}`}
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

                </div>
              </article>
            ))
          ) : (
            <div className="col-span-full rounded-[14px] border border-[#1a2238] bg-[#0b1120] px-4 py-8 text-center text-[12px] text-slate-500">
              No recent resource activity for this user yet.
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
