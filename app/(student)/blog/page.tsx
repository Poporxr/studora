import Link from "next/link";

import {
  BlogListingCard,
  BlogDesktopFeaturedCard,
  BlogDesktopListCard,
  BlogListingCategoryPill,
  BlogListingTopbar,
  BlogPagination,
} from "../_components/student-blog-listing";
import {
  blogCategories,
  studentBlogArticles,
} from "../_components/student-blog-data";

export default function BlogPage() {
  const [featuredArticle, ...otherArticles] = studentBlogArticles;

  return (
    <div className="space-y-5 pb-3 md:space-y-7">
      <BlogListingTopbar
        title="Blog"
        subtitle="Learn, grow, and stay inspired."
        backHref="/dashboard"
        searchHref="/blog"
      />

      <section className="md:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {blogCategories.map((category, index) => (
            <BlogListingCategoryPill
              key={category}
              label={category}
              active={index === 0}
            />
          ))}
        </div>
      </section>

      <section className="hidden space-y-6 md:block">
        <div className="rounded-[28px] border border-[#e2e8f0] bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-6 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-700 ring-1 ring-indigo-100">
                Student Blog
              </span>
              <div className="space-y-2">
                <h1 className="text-[34px] font-semibold tracking-tight text-slate-950">
                  Articles that help students study better
                </h1>
                <p className="max-w-2xl text-[15px] leading-7 text-slate-600">
                  Explore practical guides, revision insights, and useful reads
                  curated for smarter learning.
                </p>
              </div>
            </div>

            <Link
              href="/blog"
              aria-label="Search blog"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.05)] transition hover:border-indigo-200 hover:text-indigo-700"
            >
              <span className="sr-only">Search blog</span>
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {blogCategories.map((category, index) => (
              <BlogListingCategoryPill
                key={category}
                label={category}
                active={index === 0}
              />
            ))}
          </div>
        </div>

        {featuredArticle ? (
          <BlogDesktopFeaturedCard article={featuredArticle} />
        ) : null}

        <div className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-[20px] font-semibold tracking-tight text-slate-950">
              Latest Articles
            </h2>
            <p className="text-[14px] leading-6 text-slate-500">
              Fresh reads, revision guides, and focused study support.
            </p>
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            {otherArticles.map((article) => (
              <BlogDesktopListCard key={article.slug} article={article} />
            ))}
          </div>

          <BlogPagination />
        </div>
      </section>

      <section className="space-y-3 md:hidden">
        <h2 className="text-[18px] font-semibold tracking-tight text-slate-950">
          Latest Articles
        </h2>

        <div className="space-y-3">
          {studentBlogArticles.map((article) => (
            <BlogListingCard key={article.slug} article={article} />
          ))}
        </div>

        <BlogPagination />
      </section>
    </div>
  );
}
