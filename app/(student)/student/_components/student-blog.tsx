import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Clock3,
  Search,
  Share2,
} from "lucide-react";

import { DefaultImage, defaultImageIcons } from "./default-image";
import type { StudentBlogArticle } from "./student-blog-data";

function MetaPill({
  icon: Icon,
  label,
}: {
  icon: typeof Clock3;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--student-text-muted)]">
      <Icon className="h-3.5 w-3.5 text-[var(--student-text-soft)]" strokeWidth={2.15} />
      {label}
    </span>
  );
}

export function BlogMobileTopbar({
  title,
  subtitle,
  backHref,
  searchHref,
}: {
  title: string;
  subtitle: string;
  backHref: string;
  searchHref?: string;
}) {
  return (
    <section className="space-y-4 md:hidden">
      <div className="flex items-center">
        <Link
          href={backHref}
          aria-label="Go back"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.35} />
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[2rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
            {title}
          </h1>
          <p className="pt-2 text-[13px] leading-5 text-[var(--student-text-muted)]">{subtitle}</p>
        </div>

        {searchHref ? (
          <Link
            href={searchHref}
            aria-label="Search blog"
            className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={2.3} />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

export function BlogCategoryPill({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`relative shrink-0 rounded-full px-3.5 py-2 text-[11px] font-medium leading-none tracking-[-0.01em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--student-accent-border)] ${
        active
          ? "border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[0_8px_18px_rgba(29,155,240,0.14)]"
          : "border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:border-[var(--student-accent-border)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
      }`}
    >
      <span className="relative z-[1]">{label}</span>
      <span
        className={`absolute inset-x-2 bottom-1 h-[2px] rounded-full transition-all duration-200 ${
          active ? "bg-[var(--student-accent)] opacity-100" : "opacity-0"
        }`}
      />
    </button>
  );
}

export function BlogCard({ article }: { article: StudentBlogArticle }) {
  return (
    <Link
      href={`/student/blog/${article.slug}`}
      className="group block overflow-hidden rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] transition duration-200 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
    >
      <div className="flex">
        <div className="relative h-[140px] w-[120px] shrink-0 overflow-hidden rounded-l-[22px]">
          {article.imageSrc ? (
            <Image
              src={article.imageSrc}
              alt={article.title}
              fill
              sizes="120px"
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <DefaultImage
              alt={article.title}
              title={article.title}
              subtitle={article.author.name}
              badge={article.tag}
              tone={article.imageTone}
              icon={defaultImageIcons.article}
              className="h-full"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between px-3.5 py-3">
          <div className="min-w-0">
            <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              {article.tag}
            </span>

            <h2 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-[1.35] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
              {article.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
              {article.excerpt}
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[11px] font-semibold text-[var(--student-text-muted)]">
              {article.author.initials}
            </div>
            <p className="truncate text-[12px] font-medium text-[var(--student-text-muted)]">
              {article.author.name}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function BlogArticleHeader({
  article,
}: {
  article: StudentBlogArticle;
}) {
  return (
    <section className="space-y-5">
      {/* ACTION ROW ABOVE HEADER */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/student/blog"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
          aria-label="Back to blog"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.3} />
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            aria-label="Save article"
          >
            <Bookmark className="h-[17px] w-[17px]" strokeWidth={2.15} />
          </button>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            aria-label="Share article"
          >
            <Share2 className="h-[17px] w-[17px]" strokeWidth={2.15} />
          </button>
        </div>
      </div>

      {/* ARTICLE HEADER */}
      <div className="space-y-4">
        <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
          {article.tag}
        </span>

        <div className="space-y-3">
            <h1 className="text-[2rem] font-semibold leading-[1.12] tracking-tight text-[var(--student-text)] sm:text-[2.15rem]">
            {article.title}
          </h1>

          <p className="max-w-[38rem] text-[14px] leading-7 text-[var(--student-text-muted)]">
            {article.description}
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[13px] font-semibold text-[var(--student-text-muted)]">
            {article.author.initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-[var(--student-text)]">
              {article.author.name}
            </p>
            <p className="truncate text-[12px] text-[var(--student-text-muted)]">
              {article.author.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <MetaPill icon={Clock3} label={article.readTime} />
          <MetaPill icon={CalendarDays} label={article.publishedAt} />
          {"views" in article && article.views ? (
            <span className="inline-flex items-center text-[12px] font-medium text-[var(--student-text-muted)]">
              {article.views} views
            </span>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] shadow-[var(--student-shadow)]">
          {article.imageSrc ? (
            <div className="relative h-[220px] w-full sm:h-[280px]">
              <Image
                src={article.imageSrc}
                alt={`${article.title} cover image`}
                fill
                sizes="(max-width: 640px) 100vw, 960px"
                className="object-cover"
              />
            </div>
          ) : (
            <DefaultImage
              alt={`${article.title} cover image`}
              title={article.title}
              subtitle={article.author.name}
              badge={article.tag}
              tone={article.imageTone}
              icon={defaultImageIcons.article}
              className="h-[220px] sm:h-[280px]"
            />
          )}
        </div>
      </div>
    </section>
  );
}

export function BlogTopicsCard({
  title,
  items,
  variant = "bullets",
}: {
  title: string;
  items: string[];
  variant?: "bullets" | "list";
}) {
  if (variant === "list") {
    return (
      <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]">
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
          {title}
        </h2>

        <div className="mt-4 overflow-hidden rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
          {items.map((item, index) => (
            <div
              key={item}
              className={`flex items-center gap-3 px-3.5 py-3.5 ${
                index !== items.length - 1 ? "border-b border-[var(--student-border)]" : ""
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                <Bookmark className="h-4 w-4" strokeWidth={2.1} />
              </span>

              <p className="min-w-0 flex-1 text-[13px] font-medium text-[var(--student-text)]">
                {item}
              </p>

              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--student-surface)] text-[var(--student-accent)] ring-1 ring-[var(--student-border)]">
                <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)]">
      <h2 className="text-[15px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <div className="mt-4 rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-4 py-3.5">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item} className="flex items-start gap-3">
              <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-[var(--student-accent)]" />
              <p className="text-[13px] leading-6 text-[var(--student-text-muted)]">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BlogContentSection({
  heading,
  paragraphs,
}: {
  heading: string;
  paragraphs: string[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
        {heading}
      </h2>
      <div className="space-y-4">
        {paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-[14px] leading-8 text-[var(--student-text-muted)]">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
