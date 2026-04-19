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
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
      <Icon className="h-3.5 w-3.5 text-slate-400" strokeWidth={2.15} />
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
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.35} />
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[2rem] font-semibold leading-none tracking-tight text-slate-950">
            {title}
          </h1>
          <p className="pt-2 text-[13px] leading-5 text-slate-500">{subtitle}</p>
        </div>

        {searchHref ? (
          <Link
            href={searchHref}
            aria-label="Search blog"
            className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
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
      className={`relative shrink-0 rounded-full px-3.5 py-2 text-[11px] font-medium leading-none tracking-[-0.01em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
        active
          ? "border border-indigo-200 bg-indigo-50 text-indigo-700 shadow-[0_8px_18px_rgba(79,70,229,0.14)]"
          : "border border-[#e2e8f0] bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50 hover:text-indigo-700"
      }`}
    >
      <span className="relative z-[1]">{label}</span>
      <span
        className={`absolute inset-x-2 bottom-1 h-[2px] rounded-full transition-all duration-200 ${
          active ? "bg-indigo-600 opacity-100" : "opacity-0"
        }`}
      />
    </button>
  );
}

export function BlogCard({ article }: { article: StudentBlogArticle }) {
  return (
    <Link
      href={`/blog/${article.slug}`}
      className="group block overflow-hidden rounded-[22px] border border-[#e2e8f0] bg-white shadow-[0_12px_28px_rgba(15,23,42,0.05)] transition duration-200 hover:border-indigo-200 hover:shadow-[0_16px_34px_rgba(15,23,42,0.08)]"
    >
      <div className="flex">
        <div className="relative h-[140px] w-[120px] shrink-0 overflow-hidden rounded-l-[22px]">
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
              badge={article.tag}
              tone={article.imageTone}
              icon={defaultImageIcons.article}
              className="h-full"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between px-3.5 py-3">
          <div className="min-w-0">
            <span className="inline-flex max-w-fit items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
              {article.tag}
            </span>

            <h2 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-[1.35] tracking-tight text-slate-950 transition group-hover:text-indigo-700">
              {article.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-slate-500">
              {article.excerpt}
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-[11px] font-semibold text-slate-700">
              {article.author.initials}
            </div>
            <p className="truncate text-[12px] font-medium text-slate-700">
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
          href="/blog"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
          aria-label="Back to blog"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.3} />
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-600 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
            aria-label="Save article"
          >
            <Bookmark className="h-[17px] w-[17px]" strokeWidth={2.15} />
          </button>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-slate-600 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
            aria-label="Share article"
          >
            <Share2 className="h-[17px] w-[17px]" strokeWidth={2.15} />
          </button>
        </div>
      </div>

      {/* ARTICLE HEADER */}
      <div className="space-y-4">
        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-700 ring-1 ring-indigo-100">
          {article.tag}
        </span>

        <div className="space-y-3">
          <h1 className="text-[2rem] font-semibold leading-[1.12] tracking-tight text-slate-950 sm:text-[2.15rem]">
            {article.title}
          </h1>

          <p className="max-w-[38rem] text-[14px] leading-7 text-slate-600">
            {article.description}
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e2e8f0] bg-slate-50 text-[13px] font-semibold text-slate-700">
            {article.author.initials}
          </div>

          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-slate-900">
              {article.author.name}
            </p>
            <p className="truncate text-[12px] text-slate-500">
              {article.author.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <MetaPill icon={Clock3} label={article.readTime} />
          <MetaPill icon={CalendarDays} label={article.publishedAt} />
          {"views" in article && article.views ? (
            <span className="inline-flex items-center text-[12px] font-medium text-slate-500">
              {article.views} views
            </span>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-[24px] border border-[#e2e8f0] bg-slate-50 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          {article.imageSrc ? (
            <div className="relative h-[220px] w-full sm:h-[280px]">
              <Image
                src={article.imageSrc}
                alt={`${article.title} cover image`}
                fill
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
      <section className="rounded-[22px] border border-[#e2e8f0] bg-white p-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
          {title}
        </h2>

        <div className="mt-4 overflow-hidden rounded-[18px] border border-slate-100 bg-slate-50">
          {items.map((item, index) => (
            <div
              key={item}
              className={`flex items-center gap-3 px-3.5 py-3.5 ${
                index !== items.length - 1 ? "border-b border-slate-100" : ""
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Bookmark className="h-4 w-4" strokeWidth={2.1} />
              </span>

              <p className="min-w-0 flex-1 text-[13px] font-medium text-slate-800">
                {item}
              </p>

              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-indigo-700 ring-1 ring-slate-200">
                <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-[22px] border border-[#e2e8f0] bg-white p-4 shadow-[0_12px_28px_rgba(15,23,42,0.05)]">
      <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
        {title}
      </h2>
      <div className="mt-4 rounded-[18px] border border-slate-100 bg-slate-50 px-4 py-3.5">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item} className="flex items-start gap-3">
              <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
              <p className="text-[13px] leading-6 text-slate-700">{item}</p>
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
      <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
        {heading}
      </h2>
      <div className="space-y-4">
        {paragraphs.map((paragraph) => (
          <p key={paragraph} className="text-[14px] leading-8 text-slate-600">
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}