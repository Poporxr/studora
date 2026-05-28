import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Flag,
  MessageSquare,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  $Enums,
  ResourceReportStatus,
} from "@/app/generated/prisma/browser";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminReportRowActions } from "../../_components/reports/AdminReportRowActions";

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

function getStatusIcon(status: $Enums.ResourceReportStatus) {
  if (status === $Enums.ResourceReportStatus.OPEN) {
    return AlertTriangle;
  }
  if (status === $Enums.ResourceReportStatus.REVIEWING) {
    return Clock3;
  }
  if (status === $Enums.ResourceReportStatus.RESOLVED) {
    return CheckCircle2;
  }
  return XCircle;
}

function getStatusTone(status: $Enums.ResourceReportStatus) {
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

function getReasonTone(reason: $Enums.ResourceReportReason) {
  const tones: Record<$Enums.ResourceReportReason, string> = {
    INAPPROPRIATE: "border-rose-500/18 bg-rose-500/14 text-rose-200",
    COPYRIGHT: "border-purple-500/18 bg-purple-500/14 text-purple-200",
    MISLEADING: "border-orange-500/18 bg-orange-500/14 text-orange-200",
    SPAM: "border-red-500/18 bg-red-500/14 text-red-200",
    WRONG_COURSE: "border-yellow-500/18 bg-yellow-500/14 text-yellow-200",
    BROKEN_FILE: "border-slate-500/18 bg-slate-500/14 text-slate-200",
    OTHER: "border-indigo-500/18 bg-indigo-500/14 text-indigo-200",
  };
  return tones[reason] || tones.OTHER;
}

function getAvatarTone(
  type: "reporter" | "reviewer",
): "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-950" | "bg-[linear-gradient(135deg,#dbeafe,#93c5fd)] text-slate-950" {
  return type === "reporter"
    ? "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-950"
    : "bg-[linear-gradient(135deg,#dbeafe,#93c5fd)] text-slate-950";
}

type DetailItem = {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
};

async function getReportDetails(reportId: string) {
  const report = await prisma.resourceReport.findUnique({
    where: { id: reportId },
    include: {
      resource: {
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          course: {
            select: {
              code: true,
              title: true,
            },
          },
          author: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
      reporter: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
      reviewedBy: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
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
  const resourceHref = `/admin/resources/${report.resource.id}`;
  const reporterHref = `/admin/users/${report.reporter.id}`;
  const reviewerName = report.reviewedBy
    ? formatUserName(report.reviewedBy)
    : null;

  const StatusIcon = getStatusIcon(report.status);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6">
      <AdminBackButton />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Report Details
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Review the details of this resource report and take appropriate action.
          </p>
        </div>

        <div className="flex gap-2">
          <AdminReportRowActions
            reportId={report.id}
            reporterHref={reporterHref}
            resourceHref={resourceHref}
            status={report.status}
          />
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="space-y-8 p-6">
          {/* Status Section */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Report Status
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${getStatusTone(report.status)}`}
                >
                  <StatusIcon size={16} strokeWidth={2} />
                </div>
                <span className={`inline-flex rounded-full border px-3 py-1 text-[13px] font-medium ${getStatusTone(report.status)}`}>
                  {formatEnumLabel(report.status)}
                </span>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Report Reason
              </p>
              <span className={`mt-2.5 inline-flex rounded-full border px-3 py-1 text-[13px] font-medium ${getReasonTone(report.reason)}`}>
                {formatEnumLabel(report.reason)}
              </span>
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Report Date
              </p>
              <p className="mt-2.5 text-[13px] font-medium text-slate-100">
                {dateFormatter.format(report.createdAt)}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#1a2238]" />

          {/* Resource Information */}
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
              Reported Resource
            </p>
            <Link
              href={resourceHref}
              className="mt-3 block space-y-2 rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 transition hover:border-indigo-500/25 hover:bg-[#10172b]/80"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[14px] font-semibold text-slate-100 hover:text-indigo-300">
                    {report.resource.title}
                  </h3>
                  <p className="mt-1 truncate text-[12px] text-slate-500">
                    Course: {report.resource.course?.code ?? "Unassigned"}
                  </p>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
              </div>
              <p className="text-[11px] text-slate-400">
                Status:{" "}
                <span className="text-slate-300">
                  {formatEnumLabel(report.resource.status)}
                </span>
              </p>
            </Link>
          </div>

          <div className="h-px bg-[#1a2238]" />

          {/* Reporter Information */}
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
              Reporter
            </p>
            <Link
              href={reporterHref}
              className="mt-3 flex items-center gap-3 rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 transition hover:border-indigo-500/25 hover:bg-[#10172b]/80"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-600 text-[12px] font-semibold ${getAvatarTone("reporter")}`}
              >
                {getInitials(reporterName)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-slate-100">
                  {reporterName}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {report.reporter.email}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-600" />
            </Link>
          </div>

          {/* Reporter's Note */}
          {report.note ? (
            <>
              <div className="h-px bg-[#1a2238]" />
              <div>
                <div className="flex items-center gap-2">
                  <MessageSquare size={14} className="text-slate-500" />
                  <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    Reporter's Note
                  </p>
                </div>
                <div className="mt-3 rounded-[12px] border border-[#25314d] bg-[#10172b] p-4">
                  <p className="text-[13px] leading-relaxed text-slate-200">
                    {report.note}
                  </p>
                </div>
              </div>
            </>
          ) : null}

          {/* Reviewer Information (if available) */}
          {report.reviewedBy ? (
            <>
              <div className="h-px bg-[#1a2238]" />
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  Reviewed By
                </p>
                <div className="mt-3 flex items-start gap-4">
                  <div className="flex items-center gap-3 rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 flex-1">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-600 text-[11px] font-semibold ${getAvatarTone("reviewer")}`}
                    >
                      {getInitials(reviewerName!)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-slate-100">
                        {reviewerName}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {report.reviewedBy.email}
                      </p>
                    </div>
                  </div>
                  {report.reviewedAt ? (
                    <div className="pt-1">
                      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                        Reviewed At
                      </p>
                      <p className="mt-1 text-[12px] text-slate-100">
                        {dateTimeFormatter.format(report.reviewedAt)}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}

          {/* Resolution Note (if available) */}
          {report.resolutionNote ? (
            <>
              <div className="h-px bg-[#1a2238]" />
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-500/70" />
                  <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    Resolution Note
                  </p>
                </div>
                <div className="mt-3 rounded-[12px] border border-emerald-500/20 bg-emerald-500/10 p-4">
                  <p className="text-[13px] leading-relaxed text-slate-200">
                    {report.resolutionNote}
                  </p>
                </div>
              </div>
            </>
          ) : null}

          <div className="h-px bg-[#1a2238]" />

          {/* Timeline Info */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <div className="rounded-[12px] border border-[#25314d] bg-[#10172b] p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Created
              </p>
              <p className="mt-2 text-[12px] font-semibold text-slate-100">
                {dateFormatter.format(report.createdAt)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {dateTimeFormatter.format(report.createdAt)}
              </p>
            </div>

            {report.reviewedAt ? (
              <div className="rounded-[12px] border border-[#25314d] bg-[#10172b] p-4">
                <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  Reviewed
                </p>
                <p className="mt-2 text-[12px] font-semibold text-slate-100">
                  {dateFormatter.format(report.reviewedAt)}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {dateTimeFormatter.format(report.reviewedAt)}
                </p>
              </div>
            ) : null}

            <div className="rounded-[12px] border border-[#25314d] bg-[#10172b] p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Updated
              </p>
              <p className="mt-2 text-[12px] font-semibold text-slate-100">
                {dateFormatter.format(report.updatedAt)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {dateTimeFormatter.format(report.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Related Resources Section */}
      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-6 py-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-slate-50">
            Quick Links
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
          <Link
            href={resourceHref}
            className="flex items-center justify-between rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 transition hover:border-indigo-500/25 hover:bg-[#10172b]/80"
          >
            <span className="text-[13px] font-medium text-slate-100">
              View Resource
            </span>
            <ArrowRight size={16} className="text-slate-600" />
          </Link>
          <Link
            href={reporterHref}
            className="flex items-center justify-between rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 transition hover:border-indigo-500/25 hover:bg-[#10172b]/80"
          >
            <span className="text-[13px] font-medium text-slate-100">
              View Reporter Profile
            </span>
            <ArrowRight size={16} className="text-slate-600" />
          </Link>
          <Link
            href="/admin/reports"
            className="flex items-center justify-between rounded-[12px] border border-[#25314d] bg-[#10172b] p-4 transition hover:border-indigo-500/25 hover:bg-[#10172b]/80"
          >
            <span className="text-[13px] font-medium text-slate-100">
              Back to All Reports
            </span>
            <ArrowRight size={16} className="text-slate-600" />
          </Link>
        </div>
      </section>
    </div>
  );
}
