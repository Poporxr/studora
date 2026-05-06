"use client";

import Link from "next/link";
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

import { AdminConfirmModal } from "../AdminConfirmModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

export type AdminBlogStat = {
  label: string;
  value: string;
  delta: string;
  up: boolean;
  sub: string;
  icon: "archived" | "authors" | "drafts" | "published" | "total";
  iconBg: string;
};

export type AdminBlogFilterOption = {
  href: string;
  label: string;
  selected: boolean;
  value: string;
};

export type AdminBlogRow = {
  author: string;
  authorMeta: string;
  category: string;
  categoryTone: string;
  id: string;
  published: string;
  slug: string;
  status: string;
  statusTone: string;
  title: string;
};

export type AdminBlogPagination = {
  currentPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  items: Array<
    | "..."
    | {
        href: string;
        page: number;
      }
  >;
  nextHref: string;
  previousHref: string;
};

type AdminBlogPageClientProps = {
  categoryOptions: AdminBlogFilterOption[];
  pagination: AdminBlogPagination;
  posts: AdminBlogRow[];
  query: string;
  selectedCategoryLabel: string;
  selectedStatusLabel: string;
  stats: AdminBlogStat[];
  statusOptions: AdminBlogFilterOption[];
};

const statIcons = {
  archived: BookText,
  authors: UserPen,
  drafts: PenSquare,
  published: FileText,
  total: BookText,
};

function SelectFilter({
  label,
  options,
}: {
  label: string;
  options: AdminBlogFilterOption[];
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 min-w-[150px] items-center justify-between gap-3 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-200 transition hover:border-indigo-500/25"
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={13} className="shrink-0 text-slate-500" />
      </button>

      {open ? (
        <div className="absolute right-0 top-11 z-50 w-48 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.3)]">
          {options.map((option) => (
            <Link
              key={option.value}
              href={option.href}
              className={`flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] transition ${
                option.selected
                  ? "bg-violet-500/10 text-violet-200"
                  : "text-slate-200 hover:bg-white/[0.04]"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function AdminBlogPageClient({
  categoryOptions,
  pagination,
  posts,
  query,
  selectedCategoryLabel,
  selectedStatusLabel,
  stats,
  statusOptions,
}: AdminBlogPageClientProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const selectedCategoryValue =
    categoryOptions.find((option) => option.selected)?.value ?? "all";
  const selectedStatusValue =
    statusOptions.find((option) => option.selected)?.value ?? "all";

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
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
          >
            <Plus size={14} />
            New Post
          </button>
        </div>
      </div>

      <section className="rounded-[18px] border border-[#1c2740] bg-[#0d1326] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {stats.map((stat) => {
            const Icon = statIcons[stat.icon];

            return (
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
                    <Icon className="h-3 w-3" strokeWidth={2} />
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
            );
          })}
        </div>
      </section>

      <section className="relative rounded-[18px] border border-[#1c2740] bg-[#0d1326] shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="border-b border-[#1a2238] bg-[#10172b]/65 px-4 py-3">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <form
              action="/admin/blog"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 sm:w-[320px] lg:w-[420px]"
            >
              {selectedCategoryValue !== "all" ? (
                <input
                  type="hidden"
                  name="category"
                  value={selectedCategoryValue}
                />
              ) : null}
              {selectedStatusValue !== "all" ? (
                <input type="hidden" name="status" value={selectedStatusValue} />
              ) : null}
              <button
                type="submit"
                className="shrink-0 text-slate-500 transition hover:text-slate-300"
                aria-label="Search posts"
              >
                <Search size={15} />
              </button>
              <input
                name="q"
                defaultValue={query}
                placeholder="Search posts..."
                className="w-full border-none bg-transparent text-[12px] text-slate-100 outline-none placeholder:text-slate-500"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <SelectFilter
                label={selectedCategoryLabel}
                options={categoryOptions}
              />
              <SelectFilter label={selectedStatusLabel} options={statusOptions} />
            </div>
          </div>
        </div>

        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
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
                <th className="w-[12%] border-b border-[#1a2238] py-3 pl-6 pr-5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.06em] text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {posts.length > 0 ? (
                posts.map((post) => (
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
                          <div className="max-w-[320px] truncate text-[12.5px] font-medium text-slate-100">
                            {post.title}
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
                      <div className="truncate text-[12.5px] font-medium text-slate-100">
                        {post.author}
                      </div>
                      <div className="mt-0.5 truncate text-[10.5px] text-slate-500">
                        {post.authorMeta}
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

                    <td className="py-3.5 pl-6 pr-5">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/admin/blog/${post.slug}`}
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
                        >
                          <Eye size={12.5} />
                        </Link>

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
                              <Link
                                href={`/admin/blog/${post.slug}`}
                                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
                              >
                                View post
                              </Link>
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
                ))
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[12px] text-slate-500"
                  >
                    No blog posts match those filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-center rounded-[18px] border border-[#1c2740] bg-[#0d1326] px-4 py-3 shadow-[0_12px_30px_rgba(0,0,0,0.16)]">
        <div className="flex items-center gap-2">
          <Link
            href={pagination.previousHref}
            aria-disabled={!pagination.hasPreviousPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasPreviousPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronLeft size={14} />
          </Link>
          {pagination.items.map((item, index) =>
            item === "..." ? (
              <span
                key={`gap-${index}`}
                className="inline-flex h-8 w-8 items-center justify-center text-[12px] font-medium text-slate-600"
              >
                ...
              </span>
            ) : (
              <Link
                key={item.page}
                href={item.href}
                aria-current={
                  item.page === pagination.currentPage ? "page" : undefined
                }
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium transition ${
                  item.page === pagination.currentPage
                    ? "border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)]"
                    : "border-[#25314d] bg-[#0b1120] text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                }`}
              >
                {item.page}
              </Link>
            ),
          )}
          <Link
            href={pagination.nextHref}
            aria-disabled={!pagination.hasNextPage}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#25314d] bg-[#0b1120] transition ${
              pagination.hasNextPage
                ? "text-slate-400 hover:border-indigo-500/25 hover:text-indigo-300"
                : "pointer-events-none text-slate-700"
            }`}
          >
            <ChevronRight size={14} />
          </Link>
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
    </div>
  );
}
