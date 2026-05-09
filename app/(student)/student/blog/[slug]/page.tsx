import Link from "next/link";
import { notFound } from "next/navigation";

import {
  BlogArticleHeader,
  BlogContentSection,
  BlogTopicsCard,
} from "../../_components/student-blog";
import { getStudentBlogArticle } from "../../_components/student-blog-db";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getStudentBlogArticle(slug);

  if (!article) {
    notFound();
  }

  return (
    <div className="space-y-6 pb-3 md:space-y-8">
      <BlogArticleHeader article={article} />

      <BlogTopicsCard title="What You'll Learn" items={article.learnings} />

      <section className="space-y-6">
        {article.sections.map((section) => (
          <BlogContentSection
            key={section.heading}
            heading={section.heading}
            paragraphs={section.paragraphs}
          />
        ))}
      </section>

      <BlogTopicsCard title="Core Topics" items={article.topics} variant="list" />

      <div className="pb-2">
        <Link
          href="/student/courses"
          className="inline-flex w-full items-center justify-center rounded-[18px] bg-[var(--student-accent)] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
        >
          Continue Reading
        </Link>
      </div>
    </div>
  );
}
