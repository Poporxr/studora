"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  BookOpen,
  CalendarDays,
  Clock3,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers3,
  MoreVertical,
  Share2,
  Sparkles,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AdminBackButton } from "../AdminBackButton";
import { AdminConfirmModal } from "../AdminConfirmModal";
import { AdminSubmissionPdfPreview } from "../submissions/AdminSubmissionPdfPreview";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

export type AdminResourceDetail = {
  title: string;
  status: string;
  statusTone: string;
  course: string;
  department: string;
  uploader: string;
  email: string;
  uploadedAt: string;
  submittedAt: string;
  description: string;
  size: string;
  pages: string;
  type: string;
  year: string;
  semester: string;
  filename: string;
  path: string;
  fileUrl: string;
  downloadUrl: string;
  ext: string;
  extTone: string;
  views: string;
  downloads: string;
  users: string;
  reviewNote: string;
};

export type AdminResourceTag = {
  label: string;
  className: string;
};

export type AdminResourceDetailItem = {
  label: string;
  value: string;
  icon: "calendar" | "course" | "file" | "folder" | "layers" | "semester";
};

const fallbackResource = {
  title: "Data Structures Lecture Notes.pdf",
  status: "Pending Review",
  course: "CSC 203",
  department: "Computer Science",
  uploader: "John Doe",
  email: "john.doe@student.edu",
  uploadedAt: "2 hours ago",
  submittedAt: "Apr 30, 2024 • 10:30 AM",
  description:
    "Complete lecture notes covering arrays, linked lists, stacks, queues, trees, and graph implementations. Includes examples and practice problems.",
  size: "2.4 MB",
  pages: "48",
  type: "PDF Document",
  year: "2023/2024",
  semester: "Second Semester",
  filename: "DS_Lecture_Notes_Final.pdf",
  path: "resources/2024/csc203/john-doe/data-structures-notes.pdf",
  fileUrl: "/submissions/data-structures-lecture-notes.pdf",
  downloadUrl: "/submissions/data-structures-lecture-notes.pdf",
};

const defaultDetailItems: AdminResourceDetailItem[] = [
  { label: "File Size", value: fallbackResource.size, icon: "file" },
  { label: "Pages", value: fallbackResource.pages, icon: "layers" },
  { label: "File Type", value: fallbackResource.type, icon: "folder" },
  { label: "Course Code", value: fallbackResource.course, icon: "course" },
  { label: "Academic Year", value: fallbackResource.year, icon: "calendar" },
  { label: "Semester", value: fallbackResource.semester, icon: "semester" },
];

const defaultTags: AdminResourceTag[] = [
  {
    label: "Data Structures",
    className: "border-violet-500/20 bg-violet-500/10 text-violet-200",
  },
  {
    label: "Algorithms",
    className: "border-sky-500/20 bg-sky-500/10 text-sky-200",
  },
  {
    label: "Lecture Notes",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-200",
  },
  {
    label: "CS",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-200",
  },
];

const defaultChartBars = [35, 50, 38, 34, 54, 42, 60, 63, 76, 58, 45, 62, 49, 66, 70, 84, 72];

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[18px] border border-[#1c2740] bg-[linear-gradient(180deg,#0d1326_0%,#090f20_100%)] shadow-[0_14px_34px_rgba(0,0,0,0.18)] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] text-violet-300">
          <Icon className="h-4 w-4" strokeWidth={2.1} />
        </div>

        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-50">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-[12px] text-slate-500">{description}</p>
          ) : null}
        </div>
      </div>

      {action}
    </div>
  );
}

function CompactInfoCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <div className="relative rounded-[14px] border border-[#1a2238] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-[#2a3a5f]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
          {label}
        </p>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#26314f] bg-[#0b1120] text-slate-400">
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </div>
      </div>

      <p className="mt-2 truncate text-[14px] font-semibold text-slate-100">
        {value}
      </p>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-500/25 to-transparent" />
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div
      className={`relative rounded-[14px] border bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:-translate-y-[1px] ${tone}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
          {label}
        </p>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#0b1120]/80">
          <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
        </div>
      </div>

      <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
        {value}
      </p>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-current to-transparent opacity-25" />
    </div>
  );
}

const detailItemIcons: Record<AdminResourceDetailItem["icon"], LucideIcon> = {
  calendar: CalendarDays,
  course: GraduationCap,
  file: FileText,
  folder: FolderOpen,
  layers: Layers3,
  semester: BookOpen,
};

export function AdminResourceDetailPageClient({
  chartBars = defaultChartBars,
  detailItems = defaultDetailItems,
  resource,
  tags = defaultTags,
}: {
  chartBars?: number[];
  detailItems?: AdminResourceDetailItem[];
  resource: AdminResourceDetail;
  tags?: AdminResourceTag[];
}) {
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!actionsRef.current) return;
      if (!actionsRef.current.contains(event.target as Node)) {
        setActionsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      {/* Topbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <AdminBackButton
          className="inline-flex w-fit items-center gap-2 text-[13px] font-medium text-slate-300 transition hover:text-violet-300"
          iconClassName="h-4 w-4"
          iconWrapperClassName="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120]"
        >
          Back to Resources
        </AdminBackButton>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={resource.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-3.5 text-[12px] font-semibold text-white shadow-[0_10px_22px_rgba(79,70,229,0.18)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Eye size={14} />
            Preview
          </a>

          <div className="relative" ref={actionsRef}>
            <button
              type="button"
              onClick={() => setActionsOpen((current) => !current)}
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-100 transition hover:border-violet-500/25 hover:bg-[#10172a]"
              aria-expanded={actionsOpen}
              aria-haspopup="menu"
            >
              <MoreVertical size={14} />
              More Actions
            </button>

            {actionsOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-11 z-50 w-52 rounded-[14px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_18px_44px_rgba(0,0,0,0.34)]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setActionsOpen(false)}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                >
                  <Edit3 className="h-3.5 w-3.5 text-slate-500" />
                  Edit metadata
                </button>
                <a
                  role="menuitem"
                  href={resource.downloadUrl}
                  download={resource.filename}
                  onClick={() => setActionsOpen(false)}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Download file
                </a>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setActionsOpen(false)}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                >
                  <Share2 className="h-3.5 w-3.5 text-slate-500" />
                  Copy share link
                </button>
                <div className="my-1 h-px bg-[#1a2238]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActionsOpen(false);
                    setConfirmAction({
                      title: "Archive this resource?",
                      description:
                        "This resource will be hidden from active listings but can still be restored later.",
                      confirmLabel: "Archive resource",
                      tone: "default",
                    });
                  }}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] text-amber-300 transition hover:bg-amber-500/10"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive resource
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActionsOpen(false);
                    setConfirmAction({
                      title: "Delete this resource?",
                      description:
                        "This action will permanently remove the resource record and its file reference.",
                      confirmLabel: "Delete resource",
                      tone: "danger",
                    });
                  }}
                  className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete resource
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Hero */}
      <Panel className="p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <div
              className={`flex h-[82px] w-[68px] shrink-0 flex-col overflow-hidden rounded-[15px] shadow-[0_14px_28px_rgba(244,63,94,0.14)] ${resource.extTone}`}
            >
              <div className="flex flex-1 items-center justify-center">
                <FileText className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <div className="bg-black/15 px-2 py-1 text-center text-[12px] font-bold text-current">
                {resource.ext}
              </div>
            </div>

            <div className="min-w-0">
              <span
                className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${resource.statusTone}`}
              >
                {resource.status}
              </span>

              <h1 className="mt-3 truncate text-[24px] font-semibold tracking-[-0.04em] text-slate-50">
                {resource.title}
              </h1>

              <p className="mt-2 text-[13px] text-slate-400">
                {resource.course}
                <span className="px-1.5 text-[#26314f]">•</span>
                {resource.department}
              </p>

              <p className="mt-2 max-w-3xl truncate text-[12px] text-slate-500">
                Uploaded by{" "}
                <span className="font-medium text-slate-300">{resource.uploader}</span>
                <span className="px-1.5 text-[#26314f]">•</span>
                {resource.email}
                <span className="px-1.5 text-[#26314f]">•</span>
                {resource.uploadedAt}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 lg:min-w-[430px]">
            <MetricCard
              icon={Eye}
              value={resource.views}
              label="Views"
              tone="border-violet-500/15 text-violet-300"
            />
            <MetricCard
              icon={Download}
              value={resource.downloads}
              label="Downloads"
              tone="border-sky-500/15 text-sky-300"
            />
            <MetricCard
              icon={Users}
              value={resource.users}
              label="Users"
              tone="border-emerald-500/15 text-emerald-300"
            />
          </div>
        </div>
      </Panel>

      <Panel className="rounded-[14px] p-5">
        <SectionHeader
          icon={Eye}
          title="File Preview"
          description="Review the stored resource file without opening the public asset URL."
        />

        <div className="mt-5">
          <AdminSubmissionPdfPreview
            downloadUrl={resource.downloadUrl === "#" ? "" : resource.downloadUrl}
            fileUrl={resource.fileUrl === "#" ? "" : resource.fileUrl}
            fileName={resource.filename}
          />
        </div>
      </Panel>

      <section className="space-y-4">
        <Panel className="rounded-[14px] p-5">
            <SectionHeader
              icon={Sparkles}
              title="Resource Details"
              description="File metadata, academic context, and source references."
            />

            <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="rounded-[12px] border border-[#1a2238] bg-[#0b1120]/75 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                      Description
                    </p>
                    <p className="mt-2 text-[13.5px] leading-7 text-slate-300">
                      {resource.description}
                    </p>
                  </div>

                  <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#26314f] bg-[#0d1326] text-violet-300 sm:flex">
                    <BookOpen className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#1a2238] bg-[#0b1120]/75 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                      Tags
                    </p>
                    <p className="mt-1 text-[12px] text-slate-500">
                      Discoverability and moderation labels.
                    </p>
                  </div>

                  <Tag className="h-4 w-4 text-slate-500" />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag.label}
                      className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${tag.className}`}
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {detailItems.map((item) => (
                <CompactInfoCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  icon={detailItemIcons[item.icon]}
                />
              ))}
            </div>

            <div className="mt-4 grid gap-3 xl:grid-cols-[0.8fr_1.2fr]">
              <div className="rounded-[12px] border border-[#1a2238] bg-[#0b1120]/75 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                      Original Filename
                    </p>
                    <p className="mt-2 truncate text-[13px] font-semibold text-slate-100">
                      {resource.filename}
                    </p>
                  </div>

                  <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                </div>
              </div>

              <div className="rounded-[12px] border border-[#1a2238] bg-[#0b1120]/75 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-slate-500">
                      Storage Path
                    </p>
                    <p className="mt-2 break-all font-mono text-[12px] leading-5 text-slate-400">
                      {resource.path}
                    </p>
                  </div>

                  <button className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0d1326] text-slate-400 transition hover:border-violet-500/25 hover:text-violet-300">
                    <Copy size={13} />
                  </button>
                </div>
              </div>
            </div>
          </Panel>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Panel className="rounded-[14px] p-5">
            <SectionHeader icon={Clock3} title="Status & Moderation" />

            <div className="mt-5 grid gap-4 lg:grid-cols-[300px_1fr] xl:grid-cols-1 2xl:grid-cols-[300px_1fr]">
              <div className="rounded-[12px] border border-amber-500/18 bg-amber-500/8 p-4">
                <div className="flex gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-300">
                    <Clock3 className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-500">Current Status</p>
                    <p className="mt-1 text-[14px] font-semibold text-slate-100">
                      {resource.status}
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-slate-500">
                      Submitted on {resource.submittedAt}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[12px] font-medium text-slate-400">Review Notes</p>

                <div className="mt-3 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-3">
                  <textarea
                    placeholder="Add review notes..."
                    defaultValue={resource.reviewNote}
                    className="min-h-[82px] w-full resize-none bg-transparent text-[13px] text-slate-100 outline-none placeholder:text-slate-500"
                  />

                  <div className="mt-2 flex justify-end">
                    <button className="rounded-[10px] bg-gradient-to-br from-indigo-500 to-indigo-700 px-3.5 py-2 text-[12px] font-semibold text-white">
                      Save Notes
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          <Panel className="rounded-[14px] p-5">
            <SectionHeader
              icon={Eye}
              title="Resource Analytics"
              description="Engagement signals across the last 30 days."
              action={
                <button className="hidden rounded-[9px] border border-[#25314d] bg-[#0b1120] px-2.5 py-1.5 text-[11px] text-slate-300 sm:inline-flex">
                  30 Days
                </button>
              }
            />

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <MetricCard
                icon={Eye}
                value={resource.views}
                label="Views"
                tone="border-violet-500/15 text-violet-300"
              />
              <MetricCard
                icon={Download}
                value={resource.downloads}
                label="Downloads"
                tone="border-sky-500/15 text-sky-300"
              />
              <MetricCard
                icon={Users}
                value={resource.users}
                label="Users"
                tone="border-emerald-500/15 text-emerald-300"
              />
            </div>

            <div className="mt-4 rounded-[12px] border border-[#1a2238] bg-[#0b1120]/75 p-4">
              <div className="flex h-[132px] items-end gap-1.5">
                {chartBars.map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-full bg-gradient-to-t from-violet-600/20 via-violet-500/55 to-violet-300"
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>

              <div className="mt-3 flex justify-between text-[10.5px] text-slate-500">
                <span>Apr 1</span>
                <span>Apr 7</span>
                <span>Apr 13</span>
                <span>Apr 19</span>
                <span>Apr 25</span>
              </div>
            </div>
          </Panel>
        </div>

      </section>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => setConfirmAction(null)}
      />
    </div>
  );
}


