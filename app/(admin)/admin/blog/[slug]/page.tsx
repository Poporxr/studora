import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  Hash,
  MessageSquareText,
  Search,
  Share2,
  Tag,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ContentStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { AdminBackButton } from "../../_components/AdminBackButton";
import { AdminBlogDetailActions } from "../../_components/blog/AdminBlogDetailActions";

export const revalidate = 120;

const imageTones = [
  "from-violet-500/20 via-[#080d1c] to-[#080d1c]",
  "from-sky-500/20 via-[#080d1c] to-[#080d1c]",
  "from-emerald-500/20 via-[#080d1c] to-[#080d1c]",
  "from-amber-500/20 via-[#080d1c] to-[#080d1c]",
  "from-rose-500/20 via-[#080d1c] to-[#080d1c]",
] as const;

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getMetadataNumber(metadata: unknown, key: string) {
  if (!isRecord(metadata)) return null;
  const value = metadata[key];

  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value: Date | null) {
  return value ? dateFormatter.format(value) : "Unpublished";
}

function estimateReadTime(content: string, metadata: unknown) {
  const metadataMinutes = getMetadataNumber(metadata, "readingMinutes");
  if (metadataMinutes) return `${metadataMinutes} min read`;

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
} | null) {
  const name = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
    : "";
  const authorName = name || user?.email || "Studora Team";

  return {
    initials: getInitials(authorName),
    name: authorName,
    role: user?.role === "ADMIN" ? "Studora Team" : "Student Contributor",
  };
}

function getStatusStyles(status: ContentStatus) {
  if (status === ContentStatus.PUBLISHED) {
    return {
      dot: "bg-emerald-400",
      label: "Published" as const,
      pill: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
    };
  }

  if (status === ContentStatus.DRAFT) {
    return {
      dot: "bg-amber-400",
      label: "Draft" as const,
      pill: "border-amber-500/25 bg-amber-500/10 text-amber-300",
    };
  }

  if (status === ContentStatus.SCHEDULED) {
    return {
      dot: "bg-blue-400",
      label: "Scheduled" as const,
      pill: "border-blue-500/25 bg-blue-500/10 text-blue-300",
    };
  }

  return {
    dot: "bg-slate-500",
    label: "Archived" as const,
    pill: "border-slate-500/25 bg-slate-500/10 text-slate-400",
  };
}

function getCategoryTone(category: string) {
  const tones = [
    "border-violet-500/20 bg-violet-500/10 text-violet-300",
    "border-sky-500/20 bg-sky-500/10 text-sky-300",
    "border-blue-500/20 bg-blue-500/10 text-blue-300",
    "border-amber-500/20 bg-amber-500/10 text-amber-300",
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  ];
  const total = category
    .split("")
    .reduce((sum, character) => sum + character.charCodeAt(0), 0);

  return tones[total % tones.length];
}

function toneForSlug(slug: string) {
  const total = slug
    .split("")
    .reduce((sum, character) => sum + character.charCodeAt(0), 0);

  return imageTones[total % imageTones.length];
}

function parseContent(content: string, excerpt: string | null) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const sections: Array<{ heading: string; paragraphs: string[] }> = [];
  const learnings: string[] = [];
  let currentHeading = "Overview";
  let currentParagraphs: string[] = [];

  for (const line of lines) {
    if (line.startsWith("# ")) continue;

    if (line.startsWith("## ")) {
      if (currentParagraphs.length > 0) {
        sections.push({ heading: currentHeading, paragraphs: currentParagraphs });
      }

      currentHeading = line.replace(/^##\s+/, "");
      currentParagraphs = [];
      continue;
    }

    if (line.startsWith("- ")) {
      learnings.push(line.replace(/^-\s+/, ""));
      continue;
    }

    currentParagraphs.push(line);
  }

  if (currentParagraphs.length > 0) {
    sections.push({ heading: currentHeading, paragraphs: currentParagraphs });
  }

  if (sections.length === 0) {
    sections.push({
      heading: "Overview",
      paragraphs: [excerpt ?? "This article is being prepared for students."],
    });
  }

  return {
    learnings:
      learnings.length > 0
        ? learnings
        : sections[0]?.paragraphs.slice(0, 3) ?? [
            "Key study ideas and practical next steps.",
          ],
    sections,
  };
}

function MetaRow({
  label,
  pill,
  value,
}: {
  label: string;
  pill?: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#161e32] py-2 last:border-0">
      <span className="shrink-0 text-[12px] text-slate-500">{label}</span>
      {pill ? (
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${pill}`}
        >
          {value}
        </span>
      ) : (
        <span className="truncate text-right text-[12px] text-slate-300">
          {value}
        </span>
      )}
    </div>
  );
}

function PanelCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#161e32] bg-[#090e1d] ${className}`}
    >
      {children}
    </div>
  );
}

function PanelHeader({
  icon: Icon,
  title,
}: {
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2.5 border-b border-[#161e32] px-5 py-3.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-[7px] border border-[#1f2d47] bg-[#0c1426] text-slate-400">
        <Icon size={13} />
      </span>
      <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-slate-200">
        {title}
      </h2>
    </div>
  );
}

export default async function AdminBlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({
    where: { slug, deletedAt: null },
    include: {
      author: {
        select: {
          email: true,
          firstName: true,
          lastName: true,
          role: true,
        },
      },
      category: { select: { name: true, slug: true } },
      tags: {
        include: {
          tag: { select: { name: true, slug: true } },
        },
      },
    },
  });

  if (!post) {
    notFound();
  }

  const status = getStatusStyles(post.status);
  const category = post.category?.name ?? "Uncategorized";
  const categoryTone = getCategoryTone(category);
  const author = formatUserName(post.author);
  const readTime = estimateReadTime(post.content, post.metadata);
  const views = getMetadataNumber(post.metadata, "views") ?? 0;
  const shares = getMetadataNumber(post.metadata, "shares") ?? 0;
  const comments = getMetadataNumber(post.metadata, "comments") ?? 0;
  const topics = post.tags.map(({ tag }) => tag.name);
  const primaryTag = topics[0] ?? category;
  const { learnings, sections } = parseContent(post.content, post.excerpt);
  const relatedPosts = await prisma.blogPost.findMany({
    where: {
      deletedAt: null,
      id: { not: post.id },
      ...(post.categoryId ? { categoryId: post.categoryId } : {}),
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 2,
    select: {
      excerpt: true,
      slug: true,
      title: true,
    },
  });
  const shownRelatedPosts =
    relatedPosts.length > 0
      ? relatedPosts
      : await prisma.blogPost.findMany({
          where: { deletedAt: null, id: { not: post.id } },
          orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
          take: 2,
          select: {
            excerpt: true,
            slug: true,
            title: true,
          },
        });

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <AdminBackButton
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#1f2d47] bg-[#0c1426] text-slate-400 transition hover:border-violet-500/30 hover:text-slate-200"
            iconClassName=""
            iconSize={14}
          >
          </AdminBackButton>
          <span className="text-[12px] text-slate-600">/</span>
          <Link
            href="/admin/blog"
            className="text-[12px] text-slate-500 transition hover:text-slate-300"
          >
            Blog
          </Link>
          <ChevronRight size={12} className="text-slate-700" />
          <span className="truncate text-[12px] font-medium text-slate-300">
            {post.title}
          </span>
        </div>
        <AdminBlogDetailActions
          postSlug={post.slug}
          postTitle={post.title}
          status={status.label}
        />
      </div>

      <PanelCard className="overflow-hidden">
        <div
          className={`relative bg-gradient-to-br ${toneForSlug(post.slug)} px-6 py-6`}
        >
          <div className="absolute right-6 top-5 hidden items-center gap-4 lg:flex">
            {[
              { icon: Eye, label: "views", val: formatNumber(views) },
              { icon: Share2, label: "shares", val: formatNumber(shares) },
              {
                icon: MessageSquareText,
                label: "comments",
                val: formatNumber(comments),
              },
            ].map(({ icon: Icon, label, val }) => (
              <div key={label} className="flex items-center gap-1.5 text-slate-400">
                <Icon size={13} />
                <span className="text-[12px] font-medium text-slate-300">
                  {val}
                </span>
                <span className="text-[11px] text-slate-600">{label}</span>
              </div>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${status.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium ${categoryTone}`}
            >
              {category}
            </span>
            <span className="inline-flex rounded-full border border-[#1f2d47] bg-[#0c1426]/60 px-2.5 py-0.5 text-[10.5px] font-medium text-slate-400">
              {primaryTag.toUpperCase()}
            </span>
          </div>

          <h1 className="max-w-3xl text-[26px] font-semibold leading-tight tracking-[-0.04em] text-slate-50 sm:text-[34px]">
            {post.title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-6 text-slate-400">
            {post.excerpt ?? sections[0]?.paragraphs[0] ?? post.title}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4 text-[12px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <UserRound size={13} />
              <span className="text-slate-300">{author.name}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDate(post.publishedAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <Globe2 size={13} />
              <span className="font-mono text-[11px] text-violet-400/80">
                /blog/{post.slug}
              </span>
            </span>
            <a
              href={`/student/blog/${post.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto hidden items-center gap-1 text-[11.5px] text-slate-500 transition hover:text-slate-300 lg:flex"
            >
              View live <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </PanelCard>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <PanelCard>
            <PanelHeader icon={BookOpenText} title="Article body" />
            <div className="space-y-5 p-5">
              <p className="border-l-2 border-[#1f2d47] pl-4 text-[13.5px] leading-7 text-slate-400">
                {post.excerpt ?? sections[0]?.paragraphs[0] ?? post.title}
              </p>

              {sections.map((section) => (
                <div key={section.heading}>
                  <h3 className="mb-2 text-[14px] font-semibold tracking-[-0.01em] text-slate-100">
                    {section.heading}
                  </h3>
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="text-[13px] leading-7 text-slate-500"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              ))}

              {learnings.length > 0 ? (
                <div className="grid gap-2 pt-1 sm:grid-cols-3">
                  {learnings.slice(0, 3).map((learning) => (
                    <div
                      key={learning}
                      className="flex gap-2.5 rounded-xl border border-[#161e32] bg-[#0b1020]/60 px-3.5 py-3"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <p className="text-[12px] leading-5 text-slate-400">
                        {learning}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </PanelCard>

          <PanelCard>
            <PanelHeader icon={CalendarDays} title="Publishing timeline" />
            <div className="space-y-2 p-5">
              {[
                [
                  "Draft created",
                  "The first version of this post was created.",
                  formatDate(post.createdAt),
                ],
                [
                  "Last updated",
                  "Editorial metadata or article content changed.",
                  formatDate(post.updatedAt),
                ],
                [
                  status.label,
                  status.label === "Published"
                    ? "Post is currently visible to students."
                    : "Post is not currently live on the student blog.",
                  formatDate(post.publishedAt),
                ],
              ].map(([title, desc, date], index, items) => (
                <div key={title} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                    {index < items.length - 1 ? (
                      <span className="mt-1 w-px flex-1 bg-[#161e32]" />
                    ) : null}
                  </div>
                  <div className="min-w-0 pb-4">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-[12.5px] font-semibold text-slate-200">
                        {title}
                      </p>
                      <span className="shrink-0 text-[11px] text-slate-600">
                        {date}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-600">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <PanelCard>
            <PanelHeader icon={FileText} title="Editorial metadata" />
            <div className="px-5 py-3">
              <MetaRow label="Status" value={status.label} pill={status.pill} />
              <MetaRow label="Category" value={category} pill={categoryTone} />
              <MetaRow label="Read time" value={readTime} />
              <MetaRow label="Canonical" value={`/blog/${post.slug}`} />
              <MetaRow label="Last review" value={formatDate(post.updatedAt)} />
            </div>
          </PanelCard>

          <PanelCard>
            <PanelHeader icon={UserRound} title="Author" />
            <div className="p-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#161e32] bg-[#0b1020]/60 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-violet-300 text-[11px] font-semibold text-slate-900">
                  {author.initials}
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-slate-100">
                    {author.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{author.role}</p>
                </div>
              </div>
            </div>
          </PanelCard>

          <PanelCard>
            <PanelHeader icon={Search} title="SEO snapshot" />
            <div className="space-y-2 p-4">
              {[
                {
                  icon: Globe2,
                  label: "Meta title",
                  value: `${post.title} | Studora`,
                },
                {
                  icon: FileText,
                  label: "Meta description",
                  value: post.excerpt ?? post.title,
                },
                {
                  icon: Hash,
                  label: "Keywords",
                  value: topics.length > 0 ? topics.join(", ") : category,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#161e32] bg-[#0b1020]/60 px-3.5 py-3"
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.07em] text-slate-600">
                    <item.icon size={11} />
                    {item.label}
                  </div>
                  <p className="line-clamp-2 text-[12px] leading-5 text-slate-400">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </PanelCard>

          <PanelCard>
            <PanelHeader icon={Tag} title="Related posts" />
            <div className="space-y-2 p-4">
              {shownRelatedPosts.length > 0 ? (
                shownRelatedPosts.map((related) => (
                  <Link
                    key={related.slug}
                    href={`/admin/blog/${related.slug}`}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-[#161e32] bg-[#0b1020]/60 px-3.5 py-3 transition hover:border-violet-500/25"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-slate-200 transition group-hover:text-slate-100">
                        {related.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-5 text-slate-600">
                        {related.excerpt ?? "No excerpt has been added yet."}
                      </p>
                    </div>
                    <ChevronRight
                      size={14}
                      className="mt-0.5 shrink-0 text-slate-700 transition group-hover:text-slate-400"
                    />
                  </Link>
                ))
              ) : (
                <div className="rounded-xl border border-[#161e32] bg-[#0b1020]/60 px-3.5 py-6 text-center text-[12px] text-slate-600">
                  No related posts yet.
                </div>
              )}
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}


