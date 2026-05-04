import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Search, SlidersHorizontal } from "lucide-react";

import {
  ContentStatus,
  EnrollmentStatus,
  ResourceStatus,
  ResourceVisibility,
  UserRole,
} from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  DefaultImage,
  defaultImageIcons,
} from "../_components/default-image";
import { quickActions as baseQuickActions } from "../_components/student-dashboard-data";
import {
  StudentDashboardTimetableDesktop,
  StudentDashboardTimetableMobile,
  type StudentDashboardSchedule,
} from "../_components/student-dashboard-timetable";
import { StudentNotificationsTrigger } from "../_components/student-notifications";

const TONE_BY_INDEX = ["violet", "blue", "teal", "amber", "rose"] as const;

function getSafeImageSrc(src: string | null | undefined) {
  if (!src) {
    return null;
  }

  if (src.startsWith("/")) {
    return src;
  }

  try {
    const url = new URL(src);

    if (url.hostname === "res.cloudinary.com") {
      return src;
    }
  } catch {
    return null;
  }

  return null;
}

function getDisplayName(user: Awaited<ReturnType<typeof requireStudentUser>>) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Africa/Lagos",
    }).format(new Date()),
  );

  if (hour < 12) {
    return "Good morning,";
  }

  if (hour < 17) {
    return "Good afternoon,";
  }

  return "Good evening,";
}

function formatResourceType(type: string) {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatRelativeTime(date: Date | null) {
  if (!date) {
    return "Recently";
  }

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return days === 1 ? "Yesterday" : `${days} days ago`;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });
}

function readingMinutes(content: string) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

function timeToMinutes(value: string) {
  const [hour = "0", minute = "0"] = value.split(":");
  return Number(hour) * 60 + Number(minute);
}

function formatTime(value: string) {
  const [hourValue = "0", minuteValue = "0"] = value.split(":");
  const date = new Date();
  date.setHours(Number(hourValue), Number(minuteValue), 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatTimeRange(startsAt: string, endsAt: string) {
  return `${formatTime(startsAt)} - ${formatTime(endsAt)}`;
}

function formatNextStatus(startsAt: string, endsAt: string) {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = timeToMinutes(startsAt);
  const endMinutes = timeToMinutes(endsAt);

  if (currentMinutes >= startMinutes && currentMinutes <= endMinutes) {
    return "In progress";
  }

  if (currentMinutes < startMinutes) {
    const diff = startMinutes - currentMinutes;
    const hours = Math.floor(diff / 60);
    const minutes = diff % 60;

    if (hours === 0) {
      return `Starts in ${minutes} min${minutes === 1 ? "" : "s"}`;
    }

    return `Starts in ${hours}h${minutes ? ` ${minutes}m` : ""}`;
  }

  return "Completed";
}

function getTodayDayOfWeek() {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 7 : jsDay;
}

function buildSchedule(
  entries: Array<{
    title: string;
    location: string | null;
    startsAt: string;
    endsAt: string;
    course: { code: string } | null;
  }>,
): StudentDashboardSchedule {
  const today = new Date();
  const dayLabel = `Today, ${today.toLocaleDateString("en-US", {
    weekday: "long",
  })}`;

  if (entries.length === 0) {
    return {
      dayLabel,
      summary: "No timetable items are scheduled for today.",
      next: {
        title: "No timetable item today",
        courseCode: "FREE",
        time: "No scheduled time",
        status: "Free day",
        venue: "No venue",
      },
      remainingCount: 0,
      items: [],
    };
  }

  const sortedEntries = [...entries].sort(
    (first, second) => timeToMinutes(first.startsAt) - timeToMinutes(second.startsAt),
  );
  const currentMinutes = today.getHours() * 60 + today.getMinutes();
  const nextIndex = Math.max(
    sortedEntries.findIndex((entry) => timeToMinutes(entry.endsAt) >= currentMinutes),
    0,
  );
  const next = sortedEntries[nextIndex] ?? sortedEntries[0];
  const laterEntries = sortedEntries.filter((_, index) => index !== nextIndex);

  return {
    dayLabel,
    summary: `You have ${entries.length} timetable item${
      entries.length === 1 ? "" : "s"
    } lined up today.`,
    next: {
      title: next.title,
      courseCode: next.course?.code ?? "STUDY",
      time: formatTimeRange(next.startsAt, next.endsAt),
      status: formatNextStatus(next.startsAt, next.endsAt),
      venue: next.location ?? "No venue added",
    },
    remainingCount: laterEntries.length,
    items: laterEntries.map((entry) => ({
      title: entry.title,
      time: formatTimeRange(entry.startsAt, entry.endsAt),
      meta: entry.location ?? entry.course?.code ?? "Personal schedule",
    })),
  };
}

async function getDashboardData(user: Awaited<ReturnType<typeof requireStudentUser>>) {
  const courseEnrollments = user.studentProfile
    ? await prisma.courseEnrollment.findMany({
        where: {
          studentProfileId: user.studentProfile.id,
          status: EnrollmentStatus.ACTIVE,
        },
        include: {
          course: {
            select: {
              id: true,
              code: true,
              title: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      })
    : [];
  const courseIds = courseEnrollments.map((enrollment) => enrollment.courseId);
  const primaryCourseCode = courseEnrollments[0]?.course.code;
  const now = new Date();

  const [resources, updates, articles, timetable] = await Promise.all([
    prisma.resource.findMany({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
        publishedAt: { lte: now },
        OR: [
          { visibility: ResourceVisibility.PUBLIC },
          { visibility: ResourceVisibility.STUDENTS_ONLY },
          ...(courseIds.length
            ? [
                {
                  visibility: ResourceVisibility.COURSE_ONLY,
                  courseId: { in: courseIds },
                },
              ]
            : []),
        ],
      },
      include: {
        author: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            imageUrl: true,
          },
        },
        course: {
          select: {
            code: true,
          },
        },
        _count: {
          select: {
            files: true,
          },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 2,
    }),
    prisma.update.findMany({
      where: {
        deletedAt: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
        AND: [
          { OR: [{ targetRole: null }, { targetRole: UserRole.STUDENT }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 2,
    }),
    prisma.blogPost.findMany({
      where: {
        deletedAt: null,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
      },
      include: {
        author: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        category: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      take: 3,
    }),
    prisma.timetable.findFirst({
      where: {
        userId: user.id,
        deletedAt: null,
        isDefault: true,
      },
      include: {
        entries: {
          where: { dayOfWeek: getTodayDayOfWeek() },
          include: {
            course: {
              select: {
                code: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return {
    quickActions: baseQuickActions.map((action) =>
      action.key === "upload" && primaryCourseCode
        ? {
            ...action,
            href: `/student/courses/${primaryCourseCode}/resources`,
          }
        : action,
    ),
    recentResources: resources.map((resource) => {
      const authorName =
        [resource.author?.firstName, resource.author?.lastName]
          .filter(Boolean)
          .join(" ") ||
        resource.author?.email ||
        resource.sourceName ||
        "Studora Library";

      return {
        href: resource.course?.code
          ? `/student/courses/${resource.course.code}/resources`
          : "/student/courses",
        code: resource.course?.code ?? formatResourceType(resource.type),
        title: resource.title,
        author: authorName,
        badge:
          resource._count.files > 0
            ? `${resource._count.files} file${resource._count.files === 1 ? "" : "s"}`
            : formatResourceType(resource.type),
        authorImageSrc: getSafeImageSrc(resource.author?.imageUrl),
      };
    }),
    updates: updates.map((update) => ({
      href: "/student/updates",
      tag: update.type,
      time: formatRelativeTime(update.publishedAt ?? update.createdAt),
      title: update.title,
      body: update.body,
    })),
    articles: articles.map((article, index) => {
      const authorName =
        [article.author?.firstName, article.author?.lastName]
          .filter(Boolean)
          .join(" ") ||
        article.author?.email ||
        "Studora Editorial";

      return {
        href: `/student/blog/${article.slug}`,
        tag: article.category?.name ?? "Campus",
        title: article.title,
        meta: `${authorName} - ${readingMinutes(article.content)}`,
        imageSrc: getSafeImageSrc(article.coverImageUrl),
        imageTone: TONE_BY_INDEX[index % TONE_BY_INDEX.length],
      };
    }),
    todaySchedule: buildSchedule(timetable?.entries ?? []),
  };
}

function SectionHeading({
  title,
  href,
  action,
}: {
  title: string;
  href: string;
  action: string;
}) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-4">
      <h2 className="text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--student-accent)] transition hover:text-indigo-400"
      >
        {action}
        <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function EmptyDashboardCard({ message }: { message: string }) {
  return (
    <div className="rounded-[20px] border border-dashed border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-6 text-center text-[13px] text-[var(--student-text-muted)]">
      {message}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireStudentUser();
  const studentName = getDisplayName(user);
  const firstName = user.firstName || studentName.split(" ")[0] || "there";
  const {
    articles,
    quickActions,
    recentResources,
    todaySchedule,
    updates,
  } = await getDashboardData(user);

  return (
    <div className="space-y-7 pb-3 sm:space-y-8">
      <section className="space-y-4 pt-1 md:hidden">
        <div className="flex items-center justify-between gap-4">
          <DefaultImage
            alt="Student profile image"
            variant="avatar"
            initials={getInitials(studentName)}
            tone="violet"
            className="h-11 w-11 shrink-0 rounded-full"
          />

          <StudentNotificationsTrigger
            className="relative flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-[var(--student-text-muted)]"
            iconClassName="h-[18px] w-[18px]"
            dotClassName="absolute right-[7px] top-[6px] h-2 w-2 rounded-full bg-indigo-500 shadow-[0_0_14px_rgba(99,102,241,0.55)]"
            srLabel="Open notifications"
          />
        </div>

        <div className="min-w-0 space-y-0.5">
          <p className="text-[13px] leading-none text-[var(--student-text-muted)]">
            {getGreeting()}
          </p>
          <h1 className="truncate pt-1 text-[2rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
            {firstName}
          </h1>
          <p className="max-w-[16rem] pt-1.5 text-[13px] leading-5 text-[var(--student-text-muted)]">
            Ready to learn something new today?
          </p>
        </div>

        <label className="group flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)] transition focus-within:border-indigo-400">
          <Search className="h-[18px] w-[18px] text-[var(--student-text-soft)] transition group-focus-within:text-[var(--student-accent)]" />
          <input
            type="text"
            placeholder="Search resources, materials, tools..."
            className="w-full bg-transparent text-sm text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
          />
          <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--student-surface-alt)] text-[var(--student-text-muted)]">
            <SlidersHorizontal className="h-[16px] w-[16px]" />
          </div>
        </label>
      </section>

      <section>
        <SectionHeading title="Quick Actions" href="/student/tools" action="View All" />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.key}
                href={action.href}
                className="group relative overflow-hidden rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-3 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] sm:rounded-[20px] sm:px-4 sm:py-4"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] p-[1px] ring-1 ${action.iconWrap} sm:h-11 sm:w-11 sm:rounded-[14px]`}
                  >
                    <div
                      className={`flex h-full w-full items-center justify-center rounded-[12px] shadow-sm sm:rounded-[13px] ${action.iconCore}`}
                    >
                      <Icon
                        className="h-[17px] w-[17px] text-white sm:h-[18px] sm:w-[18px]"
                        strokeWidth={2.15}
                      />
                    </div>
                  </div>

                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)] sm:h-8 sm:w-8">
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-3 space-y-0.5 sm:mt-4 sm:space-y-1">
                  <h3 className="text-[13px] font-semibold tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)] sm:text-[14px]">
                    {action.label}
                  </h3>
                  <p className="line-clamp-2 text-[10px] leading-4 text-[var(--student-text-muted)] sm:text-[12px] sm:leading-5">
                    {action.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <StudentDashboardTimetableMobile schedule={todaySchedule} />
      <StudentDashboardTimetableDesktop schedule={todaySchedule} />

      <section>
        <SectionHeading
          title="Recent Resources"
          href="/student/courses"
          action="View All"
        />

        {recentResources.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {recentResources.map((resource) => (
            <Link
              key={resource.href}
              href={resource.href}
              className="group relative overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />

              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {resource.code}
                </span>

                <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] font-medium text-[var(--student-text-muted)]">
                  {resource.badge}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[16px] font-semibold leading-[1.45] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {resource.title}
              </h3>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--student-border)] pt-3">
                <div className="flex min-w-0 items-center gap-2.5 text-[12px] text-[var(--student-text-muted)]">
                  {resource.authorImageSrc ? (
                    <Image
                      src={resource.authorImageSrc}
                      alt={`${resource.author} profile image`}
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--student-border)]"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${resource.author} profile image`}
                      variant="avatar"
                      tone="blue"
                      icon={defaultImageIcons.avatar}
                      className="h-7 w-7 shrink-0 rounded-full ring-1 ring-[var(--student-border)]"
                    />
                  )}
                  <span className="truncate font-medium">{resource.author}</span>
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
            ))}
          </div>
        ) : (
          <EmptyDashboardCard message="No approved resources are available yet." />
        )}
      </section>

      <section>
        <SectionHeading title="Latest Updates" href="/student/updates" action="View All" />

        {updates.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {updates.map((item) => (
            <Link
              key={`${item.tag}-${item.title}`}
              href={item.href}
              className="group relative overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-surface-alt)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-text-muted)] ring-1 ring-[var(--student-border)]">
                  {item.tag}
                </span>
                <span className="shrink-0 text-[11px] font-medium text-[var(--student-text-muted)]">
                  {item.time}
                </span>
              </div>

              <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-[1.45] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {item.title}
              </h3>

              <p className="mt-2 line-clamp-3 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {item.body}
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--student-border)] pt-3">
                <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
                  Open update
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
            ))}
          </div>
        ) : (
          <EmptyDashboardCard message="No published updates are available yet." />
        )}
      </section>

      <section>
        <SectionHeading title="Latest Articles" href="/student/blog" action="View Blog" />

        {articles.length > 0 ? (
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {articles.map((article) => (
            <Link
              key={article.href}
              href={article.href}
              className="group relative flex min-w-[260px] max-w-[260px] flex-col overflow-hidden rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] sm:min-w-[300px] sm:max-w-[300px]"
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--student-border-strong)] to-transparent" />

              <div className="relative mb-4 h-[150px] overflow-hidden rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
                {article.imageSrc ? (
                  <Image
                    src={article.imageSrc}
                    alt={article.title}
                    fill
                    sizes="(max-width: 640px) 260px, 300px"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <DefaultImage
                    alt={article.title}
                    title={article.title}
                    subtitle={article.meta}
                    badge={article.tag}
                    tone={article.imageTone}
                    icon={defaultImageIcons.article}
                    className="h-full"
                  />
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {article.tag}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--student-text-soft)]">
                  Article
                </span>
              </div>

              <h3 className="mt-4 line-clamp-3 text-[16px] font-semibold leading-[1.5] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
                {article.title}
              </h3>

              <p className="mt-3 text-[12.5px] leading-5 text-[var(--student-text-muted)]">
                {article.meta}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--student-border)] pt-3">
                <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
                  Read article
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--student-surface-alt)] text-[var(--student-text-soft)] transition group-hover:bg-[var(--student-accent-soft)] group-hover:text-[var(--student-accent)]">
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
            ))}
          </div>
        ) : (
          <EmptyDashboardCard message="No published articles are available yet." />
        )}
      </section>
    </div>
  );
}
