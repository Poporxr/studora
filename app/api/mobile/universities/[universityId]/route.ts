import { NextResponse } from "next/server";

import { ResourceStatus, ResourceVisibility, type Prisma } from "@/app/generated/prisma/client";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

export const runtime = "nodejs";

const resourceSelect = {
  author: {
    select: {
      firstName: true,
      id: true,
      imageUrl: true,
      lastName: true,
      username: true,
    },
  },
  authorId: true,
  bookmarkCount: true,
  commentCount: true,
  courseId: true,
  course: {
    select: {
      code: true,
      title: true,
      department: { select: { code: true, name: true } },
      level: { select: { code: true, name: true } },
    },
  },
  createdAt: true,
  description: true,
  downloadCount: true,
  expiresAt: true,
  files: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      fileKey: true,
      fileName: true,
      id: true,
      label: true,
      mimeType: true,
      uploadedDocument: {
        select: {
          previewPages: {
            orderBy: { pageNumber: "asc" as const },
            select: {
              blurhash: true,
              height: true,
              imageUrl: true,
              pageNumber: true,
              width: true,
            },
            take: 10,
          },
        },
      },
      pageCount: true,
      sizeBytes: true,
      url: true,
    },
  },
  id: true,
  kind: true,
  pastQuestion: {
    select: {
      department: true,
      institutionName: true,
    },
  },
  pollOptions: {
    orderBy: { sortOrder: "asc" as const },
    select: { id: true, text: true, voteCount: true },
  },
  publishedAt: true,
  quizOptions: {
    orderBy: { sortOrder: "asc" as const },
    select: { answerCount: true, id: true, text: true },
  },
  reactionCount: true,
  repostCount: true,
  slug: true,
  tags: true,
  thumbnailUrl: true,
  title: true,
  termId: true,
  type: true,
  university: {
    select: {
      name: true,
      shortName: true,
    },
  },
  universityId: true,
  updatedAt: true,
  viewCount: true,
  _count: {
    select: {
      bookmarks: true,
      downloads: true,
      views: true,
    },
  },
} as const;

type UniversityResourcePayload = Prisma.ResourceGetPayload<{ select: typeof resourceSelect }>;

function formatAuthorName(author: {
  firstName: string | null;
  lastName: string | null;
  username: string | null;
} | null) {
  if (!author) return "Studora";
  return [author.firstName, author.lastName].filter(Boolean).join(" ").trim() || author.username || "Studora user";
}

async function formatFeedResources(resources: UniversityResourcePayload[], userId: string) {
  const resourceIds = resources.map((resource) => resource.id);
  const authorIds = resources.map((resource) => resource.author?.id).filter((id): id is string => Boolean(id));
  const [verifiedUserIds, imageUrls, subscriptionBadgeUserIds, bookmarks] = await Promise.all([
    getApprovedVerificationUserIds(authorIds),
    getLatestProfileImageUrls(authorIds),
    getProSubscriptionBadgeUserIds(authorIds),
    resourceIds.length > 0
      ? prisma.postBookmark.findMany({
          where: { resourceId: { in: resourceIds }, userId },
          select: { resourceId: true },
        })
      : [],
  ]);
  const bookmarkedIds = new Set(bookmarks.map((bookmark) => bookmark.resourceId));

  return resources.map((resource) => ({
    ...resource,
    author: resource.author
      ? {
          ...resource.author,
          imageUrl: getResolvedProfileImageUrl({
            fallbackUrl: resource.author.imageUrl,
            latestImageUrls: imageUrls,
            userId: resource.author.id,
          }),
          isVerified: verifiedUserIds.has(resource.author.id),
          subscriptionBadge: subscriptionBadgeUserIds.has(resource.author.id),
        }
      : null,
    createdAt: resource.createdAt.toISOString(),
    expiresAt: resource.expiresAt?.toISOString() ?? null,
    publishedAt: resource.publishedAt?.toISOString() ?? null,
    updatedAt: resource.updatedAt.toISOString(),
    viewerBookmarked: bookmarkedIds.has(resource.id),
    viewerLiked: false,
    viewerPollVoteOptionId: null,
    viewerQuizAnswer: null,
    stats: {
      bookmarks: resource.bookmarkCount + resource._count.bookmarks,
      comments: resource.commentCount,
      likes: resource.reactionCount,
      reposts: resource.repostCount,
      views: resource.viewCount + resource._count.views,
    },
  }));
}

export async function GET(
  request: Request,
  props: { params: Promise<{ universityId: string }> }
) {
  try {
    const { universityId } = await props.params;
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-university-details:${clerkId}`,
      limit: 40,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const id = decodeURIComponent(universityId);
    const university = await prisma.institution.findFirst({
      where: { id, deletedAt: null, isActive: true },
      select: {
        city: true,
        country: true,
        description: true,
        id: true,
        isVerified: true,
        logoUrl: true,
        name: true,
        ownership: true,
        shortName: true,
        state: true,
        type: true,
        website: true,
      },
    });

    if (!university) {
      return NextResponse.json({ error: "University not found" }, { status: 404 });
    }

    const baseResourceWhere = {
      deletedAt: null,
      OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }],
      status: ResourceStatus.APPROVED,
      universityId: university.id,
      visibility: {
        in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY],
      },
    };

    const [
      studentCount,
      departmentCount,
      courseCount,
      resourceCount,
      departments,
      departmentCourseGroups,
      departmentStudentGroups,
      topCourses,
      topResources,
      recentResources,
      contributorGroups,
    ] = await Promise.all([
      prisma.studentProfile.count({ where: { universityId: university.id, status: "ACTIVE" } }),
      prisma.universityDepartment.count({ where: { universityId: university.id } }),
      prisma.course.count({ where: { universityId: university.id, deletedAt: null, isActive: true } }),
      prisma.resource.count({ where: baseResourceWhere }),
      prisma.universityDepartment.findMany({
        where: { universityId: university.id },
        orderBy: { department: { name: "asc" } },
        select: {
          department: {
            select: {
              code: true,
              id: true,
              name: true,
            },
          },
        },
        take: 8,
      }),
      prisma.course.groupBy({
        by: ["departmentId"],
        where: {
          universityId: university.id,
          deletedAt: null,
          isActive: true,
          departmentId: { not: null },
        },
        _count: { _all: true },
      }),
      prisma.studentProfile.groupBy({
        by: ["departmentId"],
        where: {
          universityId: university.id,
          status: "ACTIVE",
          departmentId: { not: null },
        },
        _count: { _all: true },
      }),
      prisma.course.findMany({
        where: { universityId: university.id, deletedAt: null, isActive: true },
        orderBy: [{ usageCount: "desc" }, { createdAt: "desc" }],
        select: {
          code: true,
          id: true,
          title: true,
          usageCount: true,
          department: { select: { name: true } },
          level: { select: { name: true } },
          _count: { select: { resources: true } },
        },
        take: 8,
      }),
      prisma.resource.findMany({
        where: baseResourceWhere,
        orderBy: [
          { bookmarkCount: "desc" },
          { downloadCount: "desc" },
          { viewCount: "desc" },
        ],
        select: resourceSelect,
        take: 6,
      }),
      prisma.resource.findMany({
        where: baseResourceWhere,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: resourceSelect,
        take: 8,
      }),
      prisma.resource.groupBy({
        by: ["authorId"],
        where: {
          ...baseResourceWhere,
          authorId: { not: null },
        },
        _count: { _all: true },
        _sum: { downloadCount: true, viewCount: true },
        orderBy: { _count: { authorId: "desc" } },
        take: 6,
      }),
    ]);

    const contributorIds = contributorGroups
      .map((group) => group.authorId)
      .filter((authorId): authorId is string => Boolean(authorId));
    const [contributors, contributorImageUrls, contributorSubscriptionBadgeIds] = await Promise.all([
      contributorIds.length > 0
        ? prisma.user.findMany({
            where: { id: { in: contributorIds } },
            select: {
              firstName: true,
              id: true,
              imageUrl: true,
              lastName: true,
              username: true,
            },
          })
        : [],
      getLatestProfileImageUrls(contributorIds),
      getProSubscriptionBadgeUserIds(contributorIds),
    ]);
    const [formattedTopResources, formattedRecentResources] = await Promise.all([
      formatFeedResources(topResources, user.id),
      formatFeedResources(recentResources, user.id),
    ]);
    const contributorsById = new Map(contributors.map((contributor) => [contributor.id, contributor]));
    const courseCountsByDepartment = new Map(
      departmentCourseGroups
        .filter((group) => group.departmentId)
        .map((group) => [group.departmentId!, group._count._all])
    );
    const studentCountsByDepartment = new Map(
      departmentStudentGroups
        .filter((group) => group.departmentId)
        .map((group) => [group.departmentId!, group._count._all])
    );
    const topContributors = contributorGroups
      .map((group) => {
        const contributor = group.authorId ? contributorsById.get(group.authorId) : null;
        if (!contributor) return null;
        return {
          avatar: getResolvedProfileImageUrl({
            fallbackUrl: contributor.imageUrl,
            latestImageUrls: contributorImageUrls,
            userId: contributor.id,
          }),
          contributions: group._count._all,
          downloads: group._sum.downloadCount ?? 0,
          id: contributor.id,
          name: formatAuthorName(contributor),
          subscriptionBadge: contributorSubscriptionBadgeIds.has(contributor.id),
          username: contributor.username,
          views: group._sum.viewCount ?? 0,
        };
      })
      .filter((contributor) => contributor !== null);

    return NextResponse.json(
      {
        university: {
          ...university,
          location: [university.city, university.state, university.country].filter(Boolean).join(", "),
        },
        stats: {
          courses: courseCount,
          departments: departmentCount,
          resources: resourceCount,
          students: studentCount,
        },
        departments: departments.map(({ department }) => ({
          code: department.code,
          courses: courseCountsByDepartment.get(department.id) ?? 0,
          id: department.id,
          name: department.name,
          students: studentCountsByDepartment.get(department.id) ?? 0,
        })),
        topCourses: topCourses.map((course) => ({
          code: course.code,
          department: course.department?.name ?? null,
          id: course.id,
          level: course.level?.name ?? null,
          resources: course._count.resources,
          title: course.title,
          usageCount: course.usageCount,
        })),
        topContributors,
        topResources: formattedTopResources,
        recentResources: formattedRecentResources,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (error: unknown) {
    console.error("[mobile-university-details]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
