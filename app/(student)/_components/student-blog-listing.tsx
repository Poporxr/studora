import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Search } from "lucide-react";

import { DefaultImage, defaultImageIcons } from "./default-image";
import type { StudentBlogArticle } from "./student-blog-data";

function formatShortDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function BlogListingTopbar({
  title,
  subtitle,
  backHref,
  searchHref,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  searchHref?: string;
}) {
  return (
    <section className="space-y-4 md:hidden">
      <div className="flex items-center">
        <Link
          href={backHref}
          aria-label="Go back"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.35} />
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[2rem] font-semibold leading-none tracking-tight text-[var(--student-text)]">
            {title}
          </h1>
          {subtitle ? (
            <p className="pt-2 text-[13px] leading-5 text-[var(--student-text-muted)]">
              {subtitle}
            </p>
          ) : null}
        </div>

        {searchHref && (
          <Link
            href={searchHref}
            aria-label="Search blog"
            className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={2.3} />
          </Link>
        )}
      </div>
    </section>
  );
}

export function BlogListingCategoryPill({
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
      className={`relative shrink-0 rounded-full px-3.5 py-2 text-[11px] font-medium leading-none tracking-[-0.01em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        active
          ? "border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] text-[var(--student-accent)] shadow-[0_8px_18px_rgba(79,70,229,0.14)]"
          : "border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] hover:border-indigo-200 hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
      }`}
    >
      <span className="relative z-[1]">{label}</span>

    </button>
  );
}
export function BlogListingCard({
  article,
}: {
  article: StudentBlogArticle;
}) {
  const label = article.category ?? article.tag;
  const shortDate =
    formatShortDate(
      (article as { publishedAt?: string; date?: string }).publishedAt ??
        (article as { publishedAt?: string; date?: string }).date,
    ) || "Apr 25";

  return (
    <Link
      href={`/blog/${article.slug}`}
      className="group block overflow-hidden rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow)] transition duration-200 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)]"
    >
      <div className="flex">
        {/* IMAGE (FLUSH LEFT, TOP, BOTTOM) */}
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
              badge={label}
              tone={article.imageTone}
              icon={defaultImageIcons.article}
              className="h-full"
            />
          )}
        </div>

        {/* CONTENT */}
        <div className="flex min-w-0 flex-1 flex-col justify-between px-3.5 py-3">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              {label ? (
                <span className="inline-flex max-w-fit items-center rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                  {label}
                </span>
              ) : (
                <span />
              )}

              <span className="shrink-0 text-[11px] font-medium text-[var(--student-text-soft)]">
                {shortDate}
              </span>
            </div>

            <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-[1.35] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
              {article.title}
            </h3>

            {"excerpt" in article && article.excerpt ? (
              <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
                {article.excerpt}
              </p>
            ) : "body" in article && article.body ? (
              <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[var(--student-text-muted)]">
                {article.description}
              </p>
            ) : null}
          </div>

          {/* AUTHOR */}
          <div className="mt-3 flex items-center gap-2.5">
            {article.author.avatarSrc ? (
              <Image
                src={article.author.avatarSrc}
                alt={article.author.name}
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--student-border)]"
              />
            ) : (
              <DefaultImage
                alt={article.author.name}
                variant="avatar"
                initials={article.author.name?.charAt(0) || "A"}
                tone="violet"
                className="h-7 w-7 shrink-0 rounded-full ring-1 ring-[var(--student-border)]"
              />
            )}

            <p className="truncate text-[12px] font-medium text-[var(--student-text-muted)]">
              {article.author.name}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function BlogDesktopFeaturedCard({
  article,
}: {
  article: StudentBlogArticle;
}) {
  return (
    <Link
      href={`/blog/${article.slug}`}
      className="group hidden overflow-hidden rounded-[28px] border border-[var(--student-border)] bg-[var(--student-surface)] shadow-[var(--student-shadow-lg)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] md:grid md:grid-cols-[1.1fr_minmax(0,0.9fr)]"
    >
      <div className="relative min-h-[320px] overflow-hidden border-r border-[var(--student-border)] bg-[var(--student-surface-alt)]">
        {article.imageSrc ? (
          <Image
            src={article.imageSrc}
            alt={article.title}
            fill
            sizes="(max-width: 1024px) 100vw, 56vw"
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <DefaultImage
            alt={article.title}
            title={article.title}
            subtitle={article.author.name}
            badge={article.category}
            tone={article.imageTone}
            icon={defaultImageIcons.article}
            className="h-full"
          />
        )}
      </div>

      <div className="flex flex-col justify-between p-7">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              {article.category}
            </span>
            <span className="text-[12px] font-medium text-[var(--student-text-muted)]">
              {article.publishedAt}
            </span>
          </div>

          <div className="space-y-3">
            <h2 className="text-[28px] font-semibold leading-[1.15] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
              {article.title}
            </h2>
            <p className="max-w-xl text-[15px] leading-7 text-[var(--student-text-muted)]">
              {article.excerpt}
            </p>
          </div>
        </div>

        <div className="space-y-4 border-t border-[var(--student-border)] pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[13px] font-semibold text-[var(--student-text-muted)]">
              {article.author.initials}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-[var(--student-text)]">
                {article.author.name}
              </p>
              <p className="text-[12px] text-[var(--student-text-muted)]">{article.author.role}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12px] text-[var(--student-text-muted)]">
              <span>{article.readTime}</span>
              <span className="h-1 w-1 rounded-full bg-[var(--student-text-soft)]" />
              <span>{article.tag}</span>
            </div>

            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--student-accent)] transition group-hover:gap-1.5">
              Read article
              <ChevronRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function BlogDesktopListCard({
  article,
}: {
  article: StudentBlogArticle;
}) {
  return (
    <Link
      href={`/blog/${article.slug}`}
      className="group hidden h-full w-full items-start gap-4 rounded-[22px] border border-[var(--student-border)] bg-[var(--student-surface)] p-4 shadow-[var(--student-shadow)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--student-accent-border)] hover:shadow-[var(--student-shadow-lg)] md:flex"
    >
      <div className="relative h-[132px] w-[132px] shrink-0 overflow-hidden rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-alt)]">
        {article.imageSrc ? (
          <Image
            src={article.imageSrc}
            alt={article.title}
            fill
            className="object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <DefaultImage
            alt={article.title}
            title={article.title}
            subtitle={article.author.name}
            badge={article.category}
            tone={article.imageTone}
            icon={defaultImageIcons.article}
            className="h-full"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              {article.category}
            </span>
            <span className="text-[12px] text-[var(--student-text-muted)]">{article.publishedAt}</span>
          </div>

          <div className="space-y-2">
            <h3 className="text-[18px] font-semibold leading-[1.35] tracking-tight text-[var(--student-text)] transition group-hover:text-[var(--student-accent)]">
              {article.title}
            </h3>
            <p className="line-clamp-2 text-[13px] leading-6 text-[var(--student-text-muted)]">
              {article.excerpt}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--student-border)] pt-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] text-[12px] font-semibold text-[var(--student-text-muted)]">
              {article.author.initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-[var(--student-text)]">
                {article.author.name}
              </p>
              <p className="truncate text-[12px] text-[var(--student-text-muted)]">
                {article.readTime}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--student-accent)]">
            Open
            <ChevronRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BlogPagination() {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[20px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-3 shadow-[var(--student-shadow)]">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>

      <div className="rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3.5 py-2 text-[12px] font-semibold text-[var(--student-accent)]">
        Page 1 of 12
      </div>

      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] px-3 py-2 text-[12px] font-medium text-[var(--student-text-muted)] transition hover:border-indigo-200 hover:text-[var(--student-accent)]"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
