import { unstable_cache } from "next/cache";

import { ContentStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import type { StudentBlogArticle } from "./student-blog-data";

const imageTones = ["violet", "blue", "teal", "amber", "rose"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getMetadataNumber(metadata: unknown, key: string) {
  if (!isRecord(metadata)) return null;
  const value = metadata[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getSafeImageSrc(src: string | null | undefined) {
  if (!src) return null;

  try {
    const url = new URL(src);
    if (url.hostname === "res.cloudinary.com") {
      return src.replace("/image/upload/", "/image/upload/f_auto,q_auto,dpr_auto/");
    }
  } catch {
    return null;
  }

  return null;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(value: Date | null) {
  if (!value) return "Unpublished";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

function estimateReadTime(content: string, metadata: unknown) {
  const metadataMinutes = getMetadataNumber(metadata, "readingMinutes");
  if (metadataMinutes) return `${metadataMinutes} min read`;

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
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

  const sections: StudentBlogArticle["sections"] = [];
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
    sections,
    learnings:
      learnings.length > 0
        ? learnings
        : sections[0]?.paragraphs.slice(0, 3) ?? [
            "Key study ideas and practical next steps.",
          ],
  };
}

async function getPublishedBlogPosts() {
  return prisma.blogPost.findMany({
    where: {
      status: ContentStatus.PUBLISHED,
      deletedAt: null,
      publishedAt: { not: null },
    },
    include: {
      author: {
        select: {
          email: true,
          firstName: true,
          imageUrl: true,
          lastName: true,
          role: true,
        },
      },
      category: { select: { name: true } },
      tags: {
        include: {
          tag: { select: { name: true } },
        },
      },
    },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
  });
}

function mapPostToArticle(
  post: Awaited<ReturnType<typeof getPublishedBlogPosts>>[number],
) {
  const authorName =
    [post.author?.firstName, post.author?.lastName].filter(Boolean).join(" ") ||
    post.author?.email ||
    "Studora Team";
  const tagNames = post.tags.map(({ tag }) => tag.name);
  const primaryTag = tagNames[0] ?? post.category?.name ?? "Student Guide";
  const { sections, learnings } = parseContent(post.content, post.excerpt);

  return {
    slug: post.slug,
    category: post.category?.name ?? "Student Guide",
    tag: primaryTag.toUpperCase(),
    title: post.title,
    excerpt: post.excerpt ?? sections[0]?.paragraphs[0] ?? post.title,
    description: post.excerpt ?? sections[0]?.paragraphs[0] ?? post.title,
    publishedAt: formatDate(post.publishedAt ?? post.createdAt),
    readTime: estimateReadTime(post.content, post.metadata),
    author: {
      name: authorName,
      role: post.author?.role === "ADMIN" ? "Studora Team" : "Student Contributor",
      initials: getInitials(authorName),
      avatarSrc: getSafeImageSrc(post.author?.imageUrl),
    },
    imageSrc: getSafeImageSrc(post.coverImageUrl),
    imageTone: toneForSlug(post.slug),
    learnings,
    views: getMetadataNumber(post.metadata, "views") ?? 0,
    topics: tagNames.length > 0 ? tagNames : [post.category?.name ?? "Study"],
    sections,
  } satisfies StudentBlogArticle;
}

export const getStudentBlogIndexData = unstable_cache(
  async () => {
    const posts = await getPublishedBlogPosts();
    const articles = posts.map(mapPostToArticle);
    const categoryNames = Array.from(
      new Set(articles.map((article) => article.category).filter(Boolean)),
    );

    return {
      categories: ["All", ...categoryNames],
      articles,
    };
  },
  ["student-blog-index"],
  { revalidate: 300, tags: ["student-blog"] },
);

export const getStudentBlogArticle = unstable_cache(
  async (slug: string) => {
    const post = await prisma.blogPost.findFirst({
      where: {
        slug,
        status: ContentStatus.PUBLISHED,
        deletedAt: null,
        publishedAt: { not: null },
      },
      include: {
        author: {
          select: {
            email: true,
            firstName: true,
            imageUrl: true,
            lastName: true,
            role: true,
          },
        },
        category: { select: { name: true } },
        tags: {
          include: {
            tag: { select: { name: true } },
          },
        },
      },
    });

    return post ? mapPostToArticle(post) : null;
  },
  ["student-blog-article"],
  { revalidate: 300, tags: ["student-blog"] },
);
