import { ContentStatus, type Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  AdminBlogPageClient,
  type AdminBlogFilterOption,
  type AdminBlogPagination,
  type AdminBlogRow,
  type AdminBlogStat,
} from "../_components/blog/AdminBlogPageClient";

export const revalidate = 120;

const adminBlogPageSize = 10;

type BlogFilters = {
  category: string | null;
  page: number;
  query: string | null;
  status: ContentStatus | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function getSearchParamValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

function getSearchParamNumber(value: string | string[] | undefined) {
  const parsed = Number.parseInt(getSearchParamValue(value) ?? "", 10);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function normalizeStatus(value: string | null | undefined) {
  const normalized = value?.toUpperCase();

  return normalized && normalized in ContentStatus
    ? (normalized as ContentStatus)
    : null;
}

function formatEnumLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatPercent(value: number, total: number) {
  if (total === 0) {
    return "0.0%";
  }

  return `${((value / total) * 100).toFixed(1)}%`;
}

function formatUserName(user: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
} | null) {
  if (!user) {
    return { meta: "No assigned author", name: "Unassigned" };
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();

  return {
    meta: user.role === "ADMIN" ? "Studora Team" : "Student Contributor",
    name: name || user.email,
  };
}

function getCategoryTone(category: string) {
  const tones = [
    "border-violet-500/18 bg-violet-500/14 text-violet-200",
    "border-sky-500/18 bg-sky-500/14 text-sky-200",
    "border-blue-500/18 bg-blue-500/14 text-blue-200",
    "border-amber-500/18 bg-amber-500/14 text-amber-200",
    "border-emerald-500/18 bg-emerald-500/14 text-emerald-200",
  ];
  const total = category
    .split("")
    .reduce((sum, character) => sum + character.charCodeAt(0), 0);

  return tones[total % tones.length];
}

function getStatusTone(status: ContentStatus) {
  if (status === ContentStatus.PUBLISHED) {
    return "border-emerald-500/18 bg-emerald-500/14 text-emerald-200";
  }

  if (status === ContentStatus.DRAFT) {
    return "border-amber-500/18 bg-amber-500/14 text-amber-200";
  }

  if (status === ContentStatus.SCHEDULED) {
    return "border-blue-500/18 bg-blue-500/14 text-blue-200";
  }

  return "border-slate-500/18 bg-slate-500/10 text-slate-300";
}

function blogPageHref(filters: BlogFilters, page: number) {
  const params = new URLSearchParams();

  if (filters.query) {
    params.set("q", filters.query);
  }

  if (filters.category) {
    params.set("category", filters.category);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (page > 1) {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `/admin/blog?${query}` : "/admin/blog";
}

function blogFilterHref(
  filters: BlogFilters,
  key: "category" | "status",
  value: string | null,
) {
  return blogPageHref({ ...filters, [key]: value, page: 1 }, 1);
}

function getPaginationItems(
  filters: BlogFilters,
  currentPage: number,
  totalPages: number,
): AdminBlogPagination["items"] {
  const pages = new Set([1, totalPages]);

  for (let page = currentPage - 1; page <= currentPage + 1; page += 1) {
    if (page >= 1 && page <= totalPages) {
      pages.add(page);
    }
  }

  const sortedPages = Array.from(pages).sort((a, b) => a - b);
  const items: AdminBlogPagination["items"] = [];

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1];

    if (previousPage && page - previousPage > 1) {
      items.push("...");
    }

    items.push({ href: blogPageHref(filters, page), page });
  });

  return items;
}

async function getAdminBlogPageData({
  categorySlug,
  page,
  searchQuery,
  status,
}: {
  categorySlug: string | null;
  page: number;
  searchQuery: string | null;
  status: string | null;
}) {
  const normalizedQuery = searchQuery?.trim() || null;
  const normalizedStatus = normalizeStatus(status);
  const normalizedCategory = categorySlug?.trim() || null;
  const currentPage = Math.max(1, page);
  const skip = (currentPage - 1) * adminBlogPageSize;
  const where: Prisma.BlogPostWhereInput = {
    deletedAt: null,
    ...(normalizedStatus ? { status: normalizedStatus } : {}),
    ...(normalizedCategory ? { category: { slug: normalizedCategory } } : {}),
    ...(normalizedQuery
      ? {
          OR: [
            { title: { contains: normalizedQuery, mode: "insensitive" } },
            { slug: { contains: normalizedQuery, mode: "insensitive" } },
            { excerpt: { contains: normalizedQuery, mode: "insensitive" } },
            { content: { contains: normalizedQuery, mode: "insensitive" } },
            {
              category: {
                name: { contains: normalizedQuery, mode: "insensitive" },
              },
            },
            {
              tags: {
                some: {
                  tag: {
                    name: { contains: normalizedQuery, mode: "insensitive" },
                  },
                },
              },
            },
            {
              author: {
                OR: [
                  {
                    firstName: {
                      contains: normalizedQuery,
                      mode: "insensitive",
                    },
                  },
                  {
                    lastName: {
                      contains: normalizedQuery,
                      mode: "insensitive",
                    },
                  },
                  { email: { contains: normalizedQuery, mode: "insensitive" } },
                ],
              },
            },
          ],
        }
      : {}),
  };

  const [
    posts,
    filteredPosts,
    categories,
    totalPosts,
    publishedPosts,
    draftPosts,
    archivedPosts,
    authors,
  ] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [
        { publishedAt: "desc" },
        { updatedAt: "desc" },
        { createdAt: "desc" },
      ],
      skip,
      take: adminBlogPageSize,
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
      },
    }),
    prisma.blogPost.count({ where }),
    prisma.blogCategory.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    prisma.blogPost.count({ where: { deletedAt: null } }),
    prisma.blogPost.count({
      where: { deletedAt: null, status: ContentStatus.PUBLISHED },
    }),
    prisma.blogPost.count({
      where: { deletedAt: null, status: ContentStatus.DRAFT },
    }),
    prisma.blogPost.count({
      where: { deletedAt: null, status: ContentStatus.ARCHIVED },
    }),
    prisma.blogPost.findMany({
      where: { deletedAt: null, authorId: { not: null } },
      distinct: ["authorId"],
      select: { authorId: true },
    }),
  ]);

  const filters: BlogFilters = {
    category: normalizedCategory,
    page: currentPage,
    query: normalizedQuery,
    status: normalizedStatus,
  };
  const totalPages = Math.max(1, Math.ceil(filteredPosts / adminBlogPageSize));
  const pagination: AdminBlogPagination = {
    currentPage,
    hasNextPage: currentPage * adminBlogPageSize < filteredPosts,
    hasPreviousPage: currentPage > 1,
    items: getPaginationItems(filters, currentPage, totalPages),
    nextHref: blogPageHref(
      filters,
      currentPage * adminBlogPageSize < filteredPosts
        ? currentPage + 1
        : currentPage,
    ),
    previousHref: blogPageHref(filters, currentPage > 1 ? currentPage - 1 : 1),
  };
  const rows: AdminBlogRow[] = posts.map((post) => {
    const author = formatUserName(post.author);
    const categoryName = post.category?.name ?? "Uncategorized";

    return {
      author: author.name,
      authorMeta: author.meta,
      category: categoryName,
      categoryTone: getCategoryTone(categoryName),
      id: post.id,
      published: post.publishedAt
        ? dateFormatter.format(post.publishedAt)
        : "Unpublished",
      slug: post.slug,
      status: formatEnumLabel(post.status),
      statusTone: getStatusTone(post.status),
      title: post.title,
    };
  });
  const categoryOptions: AdminBlogFilterOption[] = [
    {
      href: blogFilterHref(filters, "category", null),
      label: "All Categories",
      selected: !filters.category,
      value: "all",
    },
    ...categories.map((category) => ({
      href: blogFilterHref(filters, "category", category.slug),
      label: category.name,
      selected: filters.category === category.slug,
      value: category.slug,
    })),
  ];
  const statusOptions: AdminBlogFilterOption[] = [
    {
      href: blogFilterHref(filters, "status", null),
      label: "All Status",
      selected: !filters.status,
      value: "all",
    },
    ...Object.values(ContentStatus).map((value) => ({
      href: blogFilterHref(filters, "status", value),
      label: formatEnumLabel(value),
      selected: filters.status === value,
      value,
    })),
  ];
  const stats: AdminBlogStat[] = [
    {
      label: "Total Posts",
      value: formatNumber(totalPosts),
      delta: formatNumber(filteredPosts),
      up: true,
      sub: "matching current view",
      icon: "total",
      iconBg: "bg-violet-500/10 border-violet-500/20 text-violet-300",
    },
    {
      label: "Published",
      value: formatNumber(publishedPosts),
      delta: formatPercent(publishedPosts, totalPosts),
      up: true,
      sub: "live on site",
      icon: "published",
      iconBg: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    },
    {
      label: "Drafts",
      value: formatNumber(draftPosts),
      delta: formatPercent(draftPosts, totalPosts),
      up: draftPosts === 0,
      sub: "awaiting edits",
      icon: "drafts",
      iconBg: "bg-amber-500/10 border-amber-500/20 text-amber-300",
    },
    {
      label: "Authors",
      value: formatNumber(authors.length),
      delta: "active",
      up: true,
      sub: "assigned contributors",
      icon: "authors",
      iconBg: "bg-blue-500/10 border-blue-500/20 text-blue-300",
    },
    {
      label: "Archived",
      value: formatNumber(archivedPosts),
      delta: formatPercent(archivedPosts, totalPosts),
      up: archivedPosts === 0,
      sub: "hidden posts",
      icon: "archived",
      iconBg: "bg-rose-500/10 border-rose-500/20 text-rose-300",
    },
  ];

  return {
    categoryOptions,
    filters,
    pagination,
    rows,
    selectedCategoryLabel:
      categoryOptions.find((option) => option.selected)?.label ??
      "All Categories",
    selectedStatusLabel:
      statusOptions.find((option) => option.selected)?.label ?? "All Status",
    stats,
    statusOptions,
  };
}

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string | string[];
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const data = await getAdminBlogPageData({
    categorySlug: getSearchParamValue(query.category),
    page: getSearchParamNumber(query.page),
    searchQuery: getSearchParamValue(query.q),
    status: getSearchParamValue(query.status),
  });

  return (
    <AdminBlogPageClient
      categoryOptions={data.categoryOptions}
      pagination={data.pagination}
      posts={data.rows}
      query={data.filters.query ?? ""}
      selectedCategoryLabel={data.selectedCategoryLabel}
      selectedStatusLabel={data.selectedStatusLabel}
      stats={data.stats}
      statusOptions={data.statusOptions}
    />
  );
}
