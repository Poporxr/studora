import { NextResponse } from "next/server";

import { ResourceStatus, type Prisma } from "@/app/generated/prisma/client";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";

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
  bookmarkCount: true,
  course: {
    select: {
      code: true,
      title: true,
      department: { select: { name: true } },
      level: { select: { name: true } },
    },
  },
  createdAt: true,
  description: true,
  downloadCount: true,
  files: {
    orderBy: { sortOrder: "asc" as const },
    select: {
      mimeType: true,
      pageCount: true,
      sizeBytes: true,
      url: true,
    },
    take: 1,
  },
  id: true,
  kind: true,
  reactionCount: true,
  thumbnailUrl: true,
  title: true,
  type: true,
  viewCount: true,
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

function formatResource(resource: UniversityResourcePayload) {
  return {
    author: resource.author
      ? {
          id: resource.author.id,
          imageUrl: resource.author.imageUrl,
          name: formatAuthorName(resource.author),
          username: resource.author.username,
        }
      : null,
    bookmarkCount: resource.bookmarkCount,
    course: resource.course
      ? {
          code: resource.course.code,
          department: resource.course.department?.name ?? null,
          level: resource.course.level?.name ?? null,
          title: resource.course.title,
        }
      : null,
    createdAt: resource.createdAt.toISOString(),
    description: resource.description,
    downloadCount: resource.downloadCount,
    file: resource.files[0] ?? null,
    id: resource.id,
    kind: resource.kind,
    reactionCount: resource.reactionCount,
    thumbnailUrl: resource.thumbnailUrl,
    title: resource.title,
    type: resource.type,
    viewCount: resource.viewCount,
  };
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
      status: ResourceStatus.APPROVED,
      universityId: university.id,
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
    const [contributors, contributorImageUrls] = await Promise.all([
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
        topResources: topResources.map(formatResource),
        recentResources: recentResources.map(formatResource),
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
