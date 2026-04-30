"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  MoreVertical,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Search,
  Folder,
  CheckCircle2,
  Clock3,
  XCircle,
  DownloadIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { AdminConfirmModal } from "../_components/AdminConfirmModal";
import { AdminUploadModal } from "../_components/AdminUploadModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

const stats = [
  {
    label: "Total Resources",
    value: "8,459",
    delta: "2.8%",
    up: true,
    sub: "vs last month",
    icon: Folder,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Approved",
    value: "7,982",
    delta: "94.4%",
    up: true,
    sub: "approval rate",
    icon: CheckCircle2,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Pending Review",
    value: "142",
    delta: "1.7%",
    up: false,
    sub: "needs attention",
    icon: Clock3,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Rejected",
    value: "335",
    delta: "3.9%",
    up: false,
    sub: "this month",
    icon: XCircle,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
  {
    label: "Downloads",
    value: "248,921",
    delta: "11.2%",
    up: true,
    sub: "this month",
    icon: DownloadIcon,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
] as const;

const resources = [
  {
    id: "data-structures-lecture-notes",
    name: "Data Structures Lecture Notes.pdf",
    size: "2.4 MB",
    ext: "PDF",
    extTone: "bg-rose-400 text-rose-950",
    course: "CSC 203",
    courseTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    uploader: "John Doe",
    role: "CS Student",
    downloads: "1,247",
    status: "Pending",
    statusTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
  },
  {
    id: "mat-201-past-questions-2019-2023",
    name: "MAT 201 Past Questions 2019-2023.docx",
    size: "5.1 MB",
    ext: "DOCX",
    extTone: "bg-sky-400 text-sky-950",
    course: "MAT 201",
    courseTone: "border-sky-500/18 bg-sky-500/14 text-sky-200",
    uploader: "Sarah Johnson",
    role: "Mathematics",
    downloads: "3,892",
    status: "Approved",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "physics-lab-manual",
    name: "Physics Lab Manual.zip",
    size: "12.8 MB",
    ext: "ZIP",
    extTone: "bg-emerald-400 text-emerald-950",
    course: "PHY 101",
    courseTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
    uploader: "Michael Chen",
    role: "Physics",
    downloads: "856",
    status: "Approved",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "introduction-to-algorithms",
    name: "Introduction to Algorithms.pptx",
    size: "8.3 MB",
    ext: "PPTX",
    extTone: "bg-violet-400 text-violet-950",
    course: "CSC 203",
    courseTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    uploader: "Emily Davis",
    role: "Computer Science",
    downloads: "2,104",
    status: "Rejected",
    statusTone: "border-rose-500/18 bg-rose-500/14 text-rose-200",
  },
  {
    id: "chemistry-formulas-sheet",
    name: "Chemistry Formulas Sheet.pdf",
    size: "1.2 MB",
    ext: "PDF",
    extTone: "bg-rose-400 text-rose-950",
    course: "CHM 101",
    courseTone: "border-amber-500/18 bg-amber-500/14 text-amber-200",
    uploader: "Alex Thompson",
    role: "Chemistry",
    downloads: "1,563",
    status: "Approved",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
  {
    id: "csc-203-assignment-2-solution",
    name: "CSC 203 Assignment 2 Solution.docx",
    size: "3.7 MB",
    ext: "DOCX",
    extTone: "bg-sky-400 text-sky-950",
    course: "CSC 203",
    courseTone: "border-violet-500/18 bg-violet-500/14 text-violet-200",
    uploader: "Lisa Wang",
    role: "Teaching Assistant",
    downloads: "4,221",
    status: "Approved",
    statusTone: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  },
] as const;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatCompactDownloads(value: string) {
  const numericValue = Number(value.replace(/,/g, ""));

  if (numericValue >= 1000) {
    const compact = numericValue / 1000;
    return `${compact.toFixed(compact >= 10 ? 0 : 1)}k`;
  }

  return value;
}

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminResources() {
  const router = useRouter();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-slate-50">
            Resources
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage and moderate all learning resources on the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Upload size={14} />
            Upload Resource
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="group relative overflow-hidden rounded-[14px] border border-white/[0.06] bg-[linear-gradient(180deg,#10172b_0%,#0b1120_100%)] px-3.5 py-3 transition hover:border-violet-400/20"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
                  {stat.label}
                </p>
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border ${stat.iconBg}`}
                >
                  <stat.icon className="h-3 w-3" strokeWidth={2} />
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between gap-2">
                <h3 className="text-[20px] font-semibold leading-none tracking-[-0.04em] text-slate-50">
                  {stat.value}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                    stat.up
                      ? "bg-emerald-500/10 text-emerald-300"
                      : stat.label === "Rejected"
                        ? "bg-rose-500/10 text-rose-300"
                        : "bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {stat.up ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {stat.delta}
                </span>
              </div>

              <p className="mt-1 text-[10.5px] text-slate-500">{stat.sub}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
              <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
                <Search size={15} className="shrink-0 text-slate-500" />
                <input
                  placeholder="Search resources..."
                  className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <SelectFilter label="All Types" />
                <SelectFilter label="All Status" />
                <SelectFilter label="Latest Uploaded" />
              </div>
            </div>
          </div>
        </div>

        <table className="w-full table-fixed border-collapse">
          <thead>
            <tr className="bg-[#0f1629]">
              <th className="w-[40%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Resource
              </th>
              <th className="w-[13%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Course
              </th>
              <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Uploader
              </th>
              <th className="w-[11%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Downloads
              </th>
              <th className="w-[8%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Status
              </th>
              <th className="w-[7%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {resources.map((resource) => (
              <tr
                key={resource.id}
                onClick={() => router.push(`/admin/resources/${resource.id}`)}
                className="cursor-pointer border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
              >
                <td className="px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[8.5px] font-bold tracking-[0.03em] ${resource.extTone}`}
                    >
                      {resource.ext}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium text-slate-100">
                        {resource.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {resource.size}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3.5">
                  <span
                    className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${resource.courseTone}`}
                  >
                    {resource.course}
                  </span>
                </td>

                <td className="px-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-[10px] font-semibold text-slate-900">
                      {initials(resource.uploader)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium text-slate-100">
                        {resource.uploader}
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                        {resource.role}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3.5 text-[12.5px] font-medium text-slate-100">
                  {formatCompactDownloads(resource.downloads)}
                </td>

                <td className="px-3 py-3.5 pr-4">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${resource.statusTone}`}
                  >
                    {resource.status}
                  </span>
                </td>

                <td className="pl-6 pr-5 py-3.5">
                  <div className="flex justify-end">
                    <div className="relative" ref={openMenuId === resource.id ? menuRef : null}>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenMenuId((current) =>
                            current === resource.id ? null : resource.id,
                          );
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                      >
                        <MoreVertical size={12.5} />
                      </button>
                      {openMenuId === resource.id ? (
                        <div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                          <Link
                            href={`/admin/resources/${resource.id}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                            }}
                            className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                          >
                            Open resource
                          </Link>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                            }}
                            className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                          >
                            Edit details
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setOpenMenuId(null);
                              setConfirmAction({
                                title: "Archive this resource?",
                                description: `${resource.name} will be hidden from student resource lists and preserved for admin review history.`,
                                confirmLabel: "Archive resource",
                                tone: "danger",
                              });
                            }}
                            className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                          >
                            Archive resource
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1.5">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronLeft size={13} />
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white">
            1
          </button>
          {[2, 3, 4, 5].map((page) => (
            <button
              key={page}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-[12px] text-slate-300 transition hover:border-indigo-500/25 hover:text-indigo-200"
            >
              {page}
            </button>
          ))}
          <span className="px-1 text-[12px] text-slate-500">...</span>
          <button className="inline-flex h-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] px-2 text-[12px] text-slate-300 transition hover:border-indigo-500/25 hover:text-indigo-200">
            846
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={13} />
          </button>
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
      <AdminUploadModal
        open={uploadOpen}
        title="Upload resource files"
        description="Choose course materials, notes, past questions, slides, or supporting files to stage for resource review."
        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg"
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
