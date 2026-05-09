"use client";

import { useState } from "react";
import Link from "next/link";

import {
  BlogListingCard,
  BlogDesktopFeaturedCard,
  BlogDesktopListCard,
  BlogListingCategoryPill,
  BlogListingTopbar,
  BlogPagination,
} from "./student-blog-listing";
import type { StudentBlogArticle } from "./student-blog-data";

const BLOG_PAGE_SIZE = 3;

export function StudentBlogIndexClient({
  articles,
  categories,
}: {
  articles: StudentBlogArticle[];
  categories: string[];
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [featuredArticle, ...otherArticles] = articles;

  const totalPages = Math.max(1, Math.ceil(otherArticles.length / BLOG_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const start = (safePage - 1) * BLOG_PAGE_SIZE;
  const paginatedDesktopArticles = otherArticles.slice(
    start,
    start + BLOG_PAGE_SIZE,
  );

  const mobileTotalPages = Math.max(
    1,
    Math.ceil(articles.length / BLOG_PAGE_SIZE),
  );
  const safeMobilePage = Math.min(currentPage, mobileTotalPages);
  const mobileStart = (safeMobilePage - 1) * BLOG_PAGE_SIZE;
  const paginatedMobileArticles = articles.slice(
    mobileStart,
    mobileStart + BLOG_PAGE_SIZE,
  );

  return (
    <div className="space-y-5 pb-3 md:space-y-7">
      <BlogListingTopbar
        title="Blog"
        subtitle="Learn, grow, and stay inspired."
        backHref="/student/home"
        searchHref="/student/blog"
      />

      <section className="md:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((category, index) => (
            <BlogListingCategoryPill
              key={category}
              label={category}
              active={index === 0}
            />
          ))}
        </div>
      </section>

      <section className="hidden space-y-6 md:block">
        <div className="rounded-[28px] border border-[var(--student-border)] bg-[linear-gradient(180deg,var(--student-surface)_0%,var(--student-surface-muted)_100%)] p-6 shadow-[var(--student-shadow-lg)]">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-[var(--student-accent-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
                Student Blog
              </span>
              <div className="space-y-2">
                <h1 className="text-[34px] font-semibold tracking-tight text-[var(--student-text)]">
                  Articles that help students study better
                </h1>
                <p className="max-w-2xl text-[15px] leading-7 text-[var(--student-text-muted)]">
                  Explore practical guides, revision insights, and useful reads
                  curated for smarter learning.
                </p>
              </div>
            </div>

            <Link
              href="/student/blog"
              aria-label="Search blog"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] shadow-[var(--student-shadow)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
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
            {categories.map((category, index) => (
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
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--student-text)]">
              Latest Articles
            </h2>
            <p className="text-[14px] leading-6 text-[var(--student-text-muted)]">
              Fresh reads, revision guides, and focused study support.
            </p>
          </div>

          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            {paginatedDesktopArticles.map((article) => (
              <BlogDesktopListCard key={article.slug} article={article} />
            ))}
          </div>

          <BlogPagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </section>

      <section className="space-y-3 md:hidden">
        <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
          Latest Articles
        </h2>

        <div className="space-y-3">
          {paginatedMobileArticles.map((article) => (
            <BlogListingCard key={article.slug} article={article} />
          ))}
        </div>

        <BlogPagination
          currentPage={safeMobilePage}
          totalPages={mobileTotalPages}
          onPageChange={setCurrentPage}
        />
      </section>
    </div>
  );
}
