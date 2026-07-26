import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Flag,
  FolderOpen,
  GraduationCap,
  History,
  MessageSquare,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Tag,
  UserRound,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { $Enums } from "@/app/generated/prisma/browser";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminReportRowActions } from "../../_components/reports/AdminReportRowActions";
import { AdminSubmissionPdfPreview } from "../../_components/submissions/AdminSubmissionPdfPreview";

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
}) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatSemester(value: number | null | undefined) {
  if (!value) return "Unassigned";
  if (value === 1) return "First Semester";
  if (value === 2) return "Second Semester";
  return `Semester ${value}`;
}

function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return "No file";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function resourceFileProxyUrl(resourceId: string, download = false) {
  const params = new URLSearchParams({ resourceId });

  if (download) {
    params.set("download", "1");
  }

  return `/api/admin/pdf-preview?${params.toString()}`;
}

function getReportStatusTone(status: $Enums.ResourceReportStatus) {
  if (status === $Enums.ResourceReportStatus.OPEN) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }
  if (status === $Enums.ResourceReportStatus.REVIEWING) {
    return "border-sky-500/18 bg-sky-500/14 text-sky-200";
  }
  if (status === $Enums.ResourceReportStatus.RESOLVED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }
  return "border-slate-500/18 bg-slate-500/14 text-slate-200";
}

function getResourceStatusTone(status: $Enums.ResourceStatus) {
  if (status === $Enums.ResourceStatus.APPROVED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }
  if (status === $Enums.ResourceStatus.PENDING_REVIEW) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }
  if (
    status === $Enums.ResourceStatus.REJECTED ||
    status === $Enums.ResourceStatus.ARCHIVED
  ) {
    return "border-rose-500/18 bg-rose-500/14 text-rose-200";
  }
  return "border-slate-500/18 bg-slate-500/14 text-slate-200";
}

function getReasonTone(reason: $Enums.ResourceReportReason) {
  const tones: Record<$Enums.ResourceReportReason, string> = {
    BROKEN_FILE: "border-slate-500/18 bg-slate-500/14 text-slate-200",
    COPYRIGHT: "border-purple-500/18 bg-purple-500/14 text-purple-200",
    INAPPROPRIATE: "border-rose-500/18 bg-rose-500/14 text-rose-200",
    MISLEADING: "border-orange-500/18 bg-orange-500/14 text-orange-200",
    OTHER: "border-indigo-500/18 bg-indigo-500/14 text-indigo-200",
    SPAM: "border-red-500/18 bg-red-500/14 text-red-200",
    WRONG_COURSE: "border-yellow-500/18 bg-yellow-500/14 text-yellow-200",
  };

  return tones[reason] || tones.OTHER;
}

function ReportStatusGlyph({
  status,
  size,
}: {
  status: $Enums.ResourceReportStatus;
  size: number;
}) {
  if (status === $Enums.ResourceReportStatus.OPEN) {
    return <AlertTriangle size={size} strokeWidth={2.1} />;
  }
  if (status === $Enums.ResourceReportStatus.REVIEWING) {
    return <Clock3 size={size} strokeWidth={2.1} />;
  }
  if (status === $Enums.ResourceReportStatus.RESOLVED) {
    return <CheckCircle2 size={size} strokeWidth={2.1} />;
  }
  return <XCircle size={size} strokeWidth={2.1} />;
}

function ReportReasonGlyph({
  reason,
  size,
}: {
  reason: $Enums.ResourceReportReason;
  size: number;
}) {
  if (reason === $Enums.ResourceReportReason.BROKEN_FILE) {
    return <FileText size={size} strokeWidth={2.1} />;
  }
  if (reason === $Enums.ResourceReportReason.WRONG_COURSE) {
    return <GraduationCap size={size} strokeWidth={2.1} />;
  }
  if (reason === $Enums.ResourceReportReason.COPYRIGHT) {
    return <ShieldAlert size={size} strokeWidth={2.1} />;
  }
  return <MessageSquareWarning size={size} strokeWidth={2.1} />;
}

function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[18px] border border-[#1b2540] bg-[linear-gradient(180deg,rgba(13,19,38,0.96)_0%,rgba(8,13,28,0.98)_100%)] shadow-[0_18px_45px_rgba(0,0,0,0.2)] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionTitle({
  action,
  description,
  icon: Icon,
  title,
}: {
  action?: ReactNode;
  description?: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#26314f] bg-[#0b1120] text-slate-300">
          <Icon size={16} strokeWidth={2.1} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-[12px] leading-5 text-slate-500">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
  );
}

function DetailTile({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
          {label}
        </p>
        <Icon className="h-3.5 w-3.5 text-slate-500" strokeWidth={2.1} />
      </div>
      <div className="mt-2 truncate text-[13px] font-semibold text-slate-100">
        {value}
      </div>
    </div>
  );
}

function PersonCard({
  email,
  href,
  label,
  name,
  tone,
}: {
  email: string;
  href?: string;
  label: string;
  name: string;
  tone: string;
}) {
  const content = (
    <div className="rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3.5 transition hover:border-violet-500/25">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
        {label}
      </p>
      <div className="mt-3 flex min-w-0 items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${tone}`}
        >
          {getInitials(name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-slate-100">
            {name}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-slate-500">
            {email}
          </span>
        </span>
      </div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

async function getReportDetails(reportId: string) {
  const report = await prisma.resourceReport.findUnique({
    where: { id: reportId },
    include: {
      reporter: {
        select: {
          email: true,
          firstName: true,
          id: true,
          lastName: true,
        },
      },
      reviewedBy: {
        select: {
          email: true,
          firstName: true,
          id: true,
          lastName: true,
        },
      },
      resource: {
        select: {
          bookmarkCount: true,
          commentCount: true,
          createdAt: true,
          description: true,
          downloadCount: true,
          files: {
            orderBy: { sortOrder: "asc" },
            select: {
              fileName: true,
              mimeType: true,
              pageCount: true,
              sizeBytes: true,
            },
            take: 1,
          },
          id: true,
          publishedAt: true,
          reports: {
            orderBy: { createdAt: "desc" },
            select: {
              createdAt: true,
              id: true,
              reason: true,
              status: true,
            },
            take: 4,
          },
          slug: true,
          status: true,
          tags: true,
          title: true,
          type: true,
          updatedAt: true,
          viewCount: true,
          visibility: true,
          author: {
            select: {
              email: true,
              firstName: true,
              id: true,
              lastName: true,
            },
          },
          course: {
            select: {
              code: true,
              title: true,
              department: { select: { name: true } },
              level: { select: { name: true } },
            },
          },
          term: {
            select: {
              name: true,
              semester: true,
              session: true,
            },
          },
          _count: {
            select: {
              reports: true,
            },
          },
        },
      },
    },
  });

  if (!report) {
    notFound();
  }

  return report;
}

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  const report = await getReportDetails(reportId);
  const reporterName = formatUserName(report.reporter);
  const reviewerName = report.reviewedBy ? formatUserName(report.reviewedBy) : "Unassigned";
  const authorName = report.resource.author
    ? formatUserName(report.resource.author)
    : "Unknown uploader";
  const resourceHref = `/admin/resources/${report.resource.id}`;
  const reporterHref = `/admin/users/${report.reporter.id}`;
  const reviewerHref = report.reviewedBy ? `/admin/users/${report.reviewedBy.id}` : undefined;
  const authorHref = report.resource.author
    ? `/admin/users/${report.resource.author.id}`
    : undefined;
  const file = report.resource.files[0];
  const fileName = file?.fileName ?? report.resource.slug;
  const hasFile = Boolean(file);
  const fileUrl = hasFile ? resourceFileProxyUrl(report.resource.id) : "";
  const downloadUrl = hasFile ? resourceFileProxyUrl(report.resource.id, true) : "";
  const relatedReports = report.resource.reports.filter(
    (relatedReport) => relatedReport.id !== report.id,
  );
  const semester = report.resource.term?.name ?? formatSemester(report.resource.term?.semester);

  const timeline = [
    {
      description: `${reporterName} submitted this report.`,
      icon: Flag,
      time: dateTimeFormatter.format(report.createdAt),
      title: "Report created",
      tone: getReasonTone(report.reason),
    },
    ...(report.status === $Enums.ResourceReportStatus.REVIEWING
      ? [
          {
            description: reviewerName === "Unassigned" ? "Review is in progress." : `${reviewerName} is reviewing this report.`,
            icon: Clock3,
            time: dateTimeFormatter.format(report.updatedAt),
            title: "Under review",
            tone: "border-sky-500/18 bg-sky-500/14 text-sky-200",
          },
        ]
      : []),
    ...(report.reviewedAt
      ? [
          {
            description: report.resolutionNote || "Moderation review was completed.",
            icon: ShieldCheck,
            time: dateTimeFormatter.format(report.reviewedAt),
            title: "Review completed",
            tone: getReportStatusTone(report.status),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <AdminBackButton
            className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-400 transition hover:text-slate-100"
          >
            Back to reports
          </AdminBackButton>
          <h1 className="mt-4 text-[26px] font-semibold tracking-[-0.04em] text-slate-50">
            Report Review
          </h1>
          <p className="mt-1.5 text-[13px] leading-6 text-slate-400">
            Triage the report, inspect the affected resource, and record the moderation outcome.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={resourceHref}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3.5 text-[12px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a]"
          >
            <FileText size={14} />
            Open resource
          </Link>
          <Link
            href={reporterHref}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3.5 text-[12px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a]"
          >
            <UserRound size={14} />
            Reporter
          </Link>
          <AdminReportRowActions
            reportId={report.id}
            reporterHref={reporterHref}
            resourceHref={resourceHref}
            status={report.status}
          />
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-[16px] border ${getReasonTone(report.reason)}`}
              >
                <ReportReasonGlyph reason={report.reason} size={28} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${getReportStatusTone(report.status)}`}
                  >
                    <ReportStatusGlyph status={report.status} size={12} />
                    {formatEnumLabel(report.status)}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${getReasonTone(report.reason)}`}
                  >
                    {formatEnumLabel(report.reason)}
                  </span>
                </div>
                <h2 className="mt-3 line-clamp-2 text-[24px] font-semibold leading-tight tracking-[-0.04em] text-slate-50">
                  {report.resource.title}
                </h2>
                <p className="mt-2 text-[13px] leading-6 text-slate-400">
                  Reported by {reporterName} on {dateFormatter.format(report.createdAt)}
                </p>
                <p className="mt-2 max-w-3xl text-[13px] leading-6 text-slate-500">
                  {report.note || "No additional note was provided by the reporter."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[#1b2540] bg-[#0b1120]/44 p-5 sm:p-6 xl:border-l xl:border-t-0">
            <DetailTile icon={Eye} label="Views" value={formatNumber(report.resource.viewCount)} />
            <DetailTile
              icon={Download}
              label="Downloads"
              value={formatNumber(report.resource.downloadCount)}
            />
            <DetailTile
              icon={MessageSquareWarning}
              label="Reports"
              value={formatNumber(report.resource._count.reports)}
            />
            <DetailTile
              icon={MessageSquare}
              label="Comments"
              value={formatNumber(report.resource.commentCount)}
            />
          </div>
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)]">
        <main className="space-y-5">
          <Panel className="p-5">
            <SectionTitle
              icon={FileText}
              title="Reported Resource"
              description="Core metadata for the resource attached to this moderation case."
              action={
                <Link
                  href={resourceHref}
                  className="hidden h-9 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-semibold text-slate-200 transition hover:border-violet-500/25 hover:bg-[#10172a] sm:inline-flex"
                >
                  View details
                  <ArrowRight size={13} />
                </Link>
              }
            />

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DetailTile
                icon={BookOpen}
                label="Course"
                value={
                  report.resource.course
                    ? `${report.resource.course.code} - ${report.resource.course.title}`
                    : "Unassigned"
                }
              />
              <DetailTile
                icon={FolderOpen}
                label="Department"
                value={report.resource.course?.department?.name ?? "Unassigned"}
              />
              <DetailTile icon={Tag} label="Type" value={report.resource.type ? formatEnumLabel(report.resource.type) : "Post"} />
              <DetailTile
                icon={ShieldCheck}
                label="Resource Status"
                value={
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] ${getResourceStatusTone(report.resource.status)}`}
                  >
                    {formatEnumLabel(report.resource.status)}
                  </span>
                }
              />
              <DetailTile
                icon={GraduationCap}
                label="Level"
                value={report.resource.course?.level?.name ?? "Unassigned"}
              />
              <DetailTile icon={CalendarDays} label="Session" value={report.resource.term?.session ?? "Unassigned"} />
            </div>

            <div className="mt-4 rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-4">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                Resource Description
              </p>
              <p className="mt-2 text-[13px] leading-6 text-slate-300">
                {report.resource.description ||
                  "No description has been added for this resource."}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {report.resource.tags.length > 0 ? (
                report.resource.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex rounded-full border border-violet-500/20 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-200"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="inline-flex rounded-full border border-[#25314d] bg-[#0b1120] px-2.5 py-1 text-[11px] text-slate-500">
                  No tags
                </span>
              )}
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle
              icon={Eye}
              title="File Preview"
              description="Preview the reported file before taking moderation action."
            />
            <div className="mt-5">
              <AdminSubmissionPdfPreview
                downloadUrl={downloadUrl}
                fileName={fileName}
                fileUrl={fileUrl}
              />
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle icon={History} title="Case Timeline" />
            <div className="mt-5 space-y-4">
              {timeline.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div key={`${item.title}-${item.time}`} className="relative flex gap-3">
                    {index < timeline.length - 1 ? (
                      <span className="absolute left-4 top-8 h-[calc(100%+0.5rem)] w-px bg-[#25314d]" />
                    ) : null}
                    <span
                      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${item.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-[12.5px] font-semibold text-slate-100">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11.5px] leading-5 text-slate-500">
                            {item.description}
                          </p>
                        </div>
                        <p className="shrink-0 text-[11px] text-slate-500">{item.time}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </main>

        <aside className="space-y-5">
          <Panel className="p-5">
            <SectionTitle icon={UserRound} title="People" />
            <div className="mt-5 space-y-3">
              <PersonCard
                email={report.reporter.email}
                href={reporterHref}
                label="Reporter"
                name={reporterName}
                tone="bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-950"
              />
              <PersonCard
                email={report.resource.author?.email ?? "No email"}
                href={authorHref}
                label="Uploader"
                name={authorName}
                tone="bg-[linear-gradient(135deg,#dbeafe,#93c5fd)] text-slate-950"
              />
              <PersonCard
                email={report.reviewedBy?.email ?? "No reviewer assigned"}
                href={reviewerHref}
                label="Reviewer"
                name={reviewerName}
                tone="bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-950"
              />
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle icon={Flag} title="Moderation Summary" />
            <div className="mt-5 grid gap-3">
              <DetailTile
                icon={Flag}
                label="Reason"
                value={
                  <span
                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] ${getReasonTone(report.reason)}`}
                  >
                    {formatEnumLabel(report.reason)}
                  </span>
                }
              />
              <DetailTile
                icon={Clock3}
                label="Created"
                value={dateTimeFormatter.format(report.createdAt)}
              />
              <DetailTile
                icon={CalendarDays}
                label="Updated"
                value={dateTimeFormatter.format(report.updatedAt)}
              />
              <DetailTile
                icon={ShieldCheck}
                label="Reviewed"
                value={report.reviewedAt ? dateTimeFormatter.format(report.reviewedAt) : "Not reviewed"}
              />
            </div>

            <div className="mt-4 rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-4">
              <div className="flex items-center gap-2">
                <MessageSquare size={14} className="text-slate-500" />
                <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                  Reporter Note
                </p>
              </div>
              <p className="mt-2 text-[13px] leading-6 text-slate-300">
                {report.note || "No reporter note was provided."}
              </p>
            </div>

            <div className="mt-3 rounded-[13px] border border-emerald-500/18 bg-emerald-500/8 p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-300" />
                <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-emerald-200">
                  Resolution Note
                </p>
              </div>
              <p className="mt-2 text-[13px] leading-6 text-slate-300">
                {report.resolutionNote || "No resolution note has been recorded yet."}
              </p>
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle icon={FileText} title="File Facts" />
            <div className="mt-5 grid gap-3">
              <DetailTile icon={FileText} label="Filename" value={fileName} />
              <DetailTile icon={FolderOpen} label="Size" value={formatFileSize(file?.sizeBytes)} />
              <DetailTile
                icon={BookOpen}
                label="Pages"
                value={file?.pageCount ? formatNumber(file.pageCount) : "N/A"}
              />
              <DetailTile
                icon={CalendarDays}
                label="Semester"
                value={semester}
              />
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionTitle icon={MessageSquareWarning} title="Related Reports" />
            <div className="mt-5 space-y-3">
              {relatedReports.length > 0 ? (
                relatedReports.map((relatedReport) => (
                  <Link
                    key={relatedReport.id}
                    href={`/admin/reports/${relatedReport.id}`}
                    className="block rounded-[13px] border border-[#1a2238] bg-[#0b1120]/68 p-3.5 transition hover:border-violet-500/25"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[13px] font-semibold text-slate-100">
                        {formatEnumLabel(relatedReport.reason)}
                      </p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${getReportStatusTone(relatedReport.status)}`}
                      >
                        {formatEnumLabel(relatedReport.status)}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] text-slate-600">
                      {dateFormatter.format(relatedReport.createdAt)}
                    </p>
                  </Link>
                ))
              ) : (
                <div className="rounded-[13px] border border-dashed border-[#25314d] bg-[#0b1120]/58 p-5 text-center">
                  <MessageSquareWarning className="mx-auto h-8 w-8 text-slate-600" />
                  <p className="mt-3 text-[13px] font-semibold text-slate-200">
                    No related reports
                  </p>
                  <p className="mt-1 text-[12px] leading-5 text-slate-500">
                    This is the only recent report attached to the resource.
                  </p>
                </div>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
