"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  MoreVertical,
  PenSquare,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  UserPen,
} from "lucide-react";
import { studentBlogArticles } from "@/app/(student)/student/_components/student-blog-data";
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
    label: "Total Posts",
    value: "128",
    delta: "6.4%",
    up: true,
    sub: "all published content",
    icon: BookText,
    iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
  },
  {
    label: "Published",
    value: "94",
    delta: "4.8%",
    up: true,
    sub: "live on site",
    icon: FileText,
    iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
  },
  {
    label: "Drafts",
    value: "21",
    delta: "2.1%",
    up: false,
    sub: "awaiting edits",
    icon: PenSquare,
    iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
  },
  {
    label: "Authors",
    value: "12",
    delta: "1 new",
    up: true,
    sub: "active contributors",
    icon: UserPen,
    iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
  },
  {
    label: "Archived",
    value: "13",
    delta: "1.3%",
    up: false,
    sub: "hidden posts",
    icon: BookText,
    iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
  },
] as const;

const categoryTones: Record<string, string> = {
  "Study Guides": "border-violet-500/18 bg-violet-500/14 text-violet-200",
  "Past Questions": "border-sky-500/18 bg-sky-500/14 text-sky-200",
  "AI Tips": "border-blue-500/18 bg-blue-500/14 text-blue-200",
  "Campus News": "border-amber-500/18 bg-amber-500/14 text-amber-200",
  Productivity: "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
};

const avatarTones = [
  "bg-[linear-gradient(135deg,#f8fafc,#c084fc)] text-slate-900",
  "bg-[linear-gradient(135deg,#fef3c7,#34d399)] text-slate-900",
  "bg-[linear-gradient(135deg,#dbeafe,#f9a8d4)] text-slate-900",
  "bg-[linear-gradient(135deg,#fde68a,#fb7185)] text-slate-900",
  "bg-[linear-gradient(135deg,#f5d0fe,#93c5fd)] text-slate-900",
  "bg-[linear-gradient(135deg,#fde68a,#60a5fa)] text-slate-900",
] as const;

const posts = studentBlogArticles.slice(0, 6).map((article, index) => ({
  id: `BLG-${String(index + 1).padStart(3, "0")}`,
  title: article.title,
  slug: article.slug,
  category: article.category,
  categoryTone:
    categoryTones[article.category] ??
    "border-slate-500/18 bg-slate-500/10 text-slate-300",
  author: article.author.name,
  authorMeta: article.author.role,
  published: article.publishedAt,
  status: index < 4 ? "Published" : index === 4 ? "Draft" : "Archived",
  statusTone:
    index < 4
      ? "border-emerald-500/18 bg-emerald-500/14 text-emerald-200"
      : index === 4
        ? "border-amber-500/18 bg-amber-500/14 text-amber-200"
        : "border-slate-500/18 bg-slate-500/10 text-slate-300",
  avatarTone: avatarTones[index % avatarTones.length],
}));

function SelectFilter({ label }: { label: string }) {
  return (
    <button className="inline-flex h-9 items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25">
      {label}
      <ChevronDown size={13} className="text-slate-500" />
    </button>
  );
}

export default function AdminBlog() {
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
            Blog
          </h1>
          <p className="mt-1.5 text-[13px] text-slate-400">
            Manage published articles, drafts, and editorial content.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]">
            <Download size={14} />
            Export Posts
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Plus size={14} />
            New Post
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
                      : "bg-rose-500/10 text-rose-300"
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
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center xl:flex-nowrap">
                <div className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]">
                  <Search size={15} className="shrink-0 text-slate-500" />
                  <input
                    placeholder="Search posts..."
                    className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <SelectFilter label="All Categories" />
                  <SelectFilter label="All Status" />
                  <SelectFilter label="All Authors" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-visible">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#0f1629]">
                <th className="w-[34%] border-b border-[#1a2238] px-4 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Post
                </th>
                <th className="w-[16%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Category
                </th>
                <th className="w-[22%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Author
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Published
                </th>
                <th className="w-[14%] border-b border-[#1a2238] px-3 py-3 text-left font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Status
                </th>
                <th className="w-[12%] border-b border-[#1a2238] pl-6 pr-5 py-3 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {posts.map((post) => (
                <tr
                  key={post.id}
                  className="border-b border-[#1a2238] transition hover:bg-white/[0.015] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-violet-500/14 text-violet-200">
                        <BookText className="h-4 w-4" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="max-w-[320px] truncate text-[12.5px] font-medium text-slate-100">
                            {post.title}
                          </div>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          /blog/{post.slug}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] ${post.categoryTone}`}
                    >
                      {post.category}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium text-slate-100">
                          {post.author}
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {post.authorMeta}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3.5 text-[12px] text-slate-400">
                    {post.published}
                  </td>

                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] ${post.statusTone}`}
                    >
                      {post.status}
                    </span>
                  </td>

                  <td className="pl-6 pr-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
                        <Eye size={12.5} />
                      </button>

                      <div
                        className="relative"
                        ref={openMenuId === post.id ? menuRef : null}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === post.id ? null : post.id,
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                        >
                          <MoreVertical size={12.5} />
                        </button>

                        {openMenuId === post.id ? (
                          <div className="absolute right-0 top-9 z-50 w-40 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              View post
                            </button>
                            <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                              Edit post
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setConfirmAction({
                                  title: "Archive this post?",
                                  description: `${post.title} will be hidden from public blog listings but kept in the editorial archive.`,
                                  confirmLabel: "Archive post",
                                  tone: "danger",
                                });
                              }}
                              className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                            >
                              Archive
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
        </div>

      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-1">
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronLeft size={14} />
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-[12px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]">
            1
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            2
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            3
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            4
          </button>
          <span className="px-1.5 text-[12px] text-slate-500">...</span>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-[12px] font-medium text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            9
          </button>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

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
        title="Upload blog files"
        description="Upload a draft, markdown file, document, or article asset to stage a new blog post."
        accept=".md,.txt,.doc,.docx,.pdf,.png,.jpg,.jpeg"
        onClose={() => setUploadOpen(false)}
      />
    </div>
  );
}
