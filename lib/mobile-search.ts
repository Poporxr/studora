import {
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { cachedJson } from "@/lib/redis";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

const PEOPLE_LIMIT = 25;
const RESOURCE_LIMIT = 25;
const COURSE_LIMIT = 25;

export type MobileSearchPerson = {
  id: string;
  name: string;
  username: string | null;
  imageUrl: string | null;
  university: string | null;
  universityShortName: string | null;
  department: string | null;
  level: string | null;
  isVerified: boolean;
  followerCount: number;
  isFollowedByMe: boolean;
};

export type MobileSearchResource = {
  id: string;
  title: string;
  type: ResourceType;
  fileType: string;
  courseCode: string | null;
  courseTitle: string | null;
  department: string | null;
  authorName: string;
  authorImageUrl: string | null;
  views: number;
  downloads: number;
  bookmarks: number;
  createdAt: string;
};

export type MobileSearchCourse = {
  id: string;
  code: string;
  title: string;
  department: string | null;
  level: string | null;
  resourceCount: number;
  enrollmentCount: number;
};

export type MobileSearchData = {
  people: MobileSearchPerson[];
  resources: MobileSearchResource[];
  courses: MobileSearchCourse[];
};

function getTerms(query: string) {
  return query
    .trim()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2)
    .slice(0, 6);
}

function textContains(term: string) {
  return { contains: term, mode: "insensitive" as const };
}

function getResourceSearchWhere(terms: string[]): Prisma.ResourceWhereInput | undefined {
  if (terms.length === 0) return undefined;
  return {
    AND: terms.map((term) => ({
      OR: [
        { title: textContains(term) },
        { description: textContains(term) },
        { tags: { has: term } },
        { course: { code: textContains(term) } },
        { course: { title: textContains(term) } },
        { author: { firstName: textContains(term) } },
        { author: { lastName: textContains(term) } },
        { author: { username: textContains(term) } },
      ],
    })),
  };
}

function getCourseSearchWhere(terms: string[]): Prisma.CourseWhereInput | undefined {
  if (terms.length === 0) return undefined;
  return {
    AND: terms.map((term) => ({
      OR: [
        { code: textContains(term) },
        { title: textContains(term) },
        { department: { name: textContains(term) } },
      ],
    })),
  };
}

function getPeopleSearchWhere(terms: string[]): Prisma.UserWhereInput | undefined {
  if (terms.length === 0) return undefined;
  return {
    AND: terms.map((term) => ({
      OR: [
        { firstName: textContains(term) },
        { lastName: textContains(term) },
        { username: textContains(term) },
        { studentProfile: { department: { name: textContains(term) } } },
      ],
    })),
  };
}

function getFileType(fileName?: string | null, mimeType?: string | null) {
  const extension = fileName?.split(".").pop()?.toUpperCase();
  if (extension && extension.length <= 5) return extension;
  if (mimeType?.includes("pdf")) return "PDF";
  return "FILE";
}

/**
 * Cached, viewer-scoped mobile search across people/resources/courses.
 * Mirrors the shape of `getStudentSearchData` (same ILIKE-term approach)
 * but tailored to the mobile client's own field/id-based conventions
 * instead of the web's href-based rows, and keyed off the mobile
 * `requireMobileAuth` caller rather than a website session.
 */
export async function getMobileSearchData({
  viewerId,
  departmentId,
  levelId,
  query,
}: {
  viewerId: string;
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
}): Promise<MobileSearchData> {
  const trimmedQuery = query.trim();

  return cachedJson({
    key: [viewerId, departmentId ?? "no-department", trimmedQuery.toLowerCase() || "empty"].join(":"),
    scope: "mobile-search",
    ttlSeconds: trimmedQuery ? 45 : 120,
    getFresh: () => getMobileSearchDataFresh({ viewerId, departmentId, levelId, query: trimmedQuery }),
  });
}

async function getMobileSearchDataFresh({
  viewerId,
  departmentId,
  levelId,
  query,
}: {
  viewerId: string;
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
}): Promise<MobileSearchData> {
  const terms = getTerms(query);

  const [resources, courses, people] = await Promise.all([
    prisma.resource.findMany({
      where: {
        deletedAt: null,
        status: ResourceStatus.APPROVED,
        visibility: { in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY, ResourceVisibility.COURSE_ONLY] },
        course: { isActive: true, deletedAt: null },
        ...(getResourceSearchWhere(terms) ?? {}),
      },
      include: {
        author: { select: { firstName: true, lastName: true, imageUrl: true } },
        course: { select: { code: true, title: true, levelId: true, department: { select: { name: true } } } },
        files: { orderBy: { sortOrder: "asc" }, take: 1 },
      },
      orderBy: terms.length > 0
        ? [{ viewCount: "desc" }, { publishedAt: "desc" }]
        : [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: RESOURCE_LIMIT,
    }),
    prisma.course.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        ...(departmentId && terms.length === 0 ? { departmentId } : {}),
        ...(getCourseSearchWhere(terms) ?? {}),
      },
      include: {
        department: { select: { name: true } },
        level: { select: { name: true } },
        _count: { select: { resources: true, enrollments: true } },
      },
      orderBy: [{ code: "asc" }],
      take: COURSE_LIMIT,
    }),
    prisma.user.findMany({
      where: {
        id: { not: viewerId },
        status: UserStatus.ACTIVE,
        deletedAt: null,
        studentProfile: { isNot: null },
        ...(getPeopleSearchWhere(terms) ?? {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        imageUrl: true,
        studentProfile: {
          select: {
            university: { select: { name: true, shortName: true } },
            department: { select: { name: true } },
            level: { select: { name: true } },
          },
        },
        _count: { select: { followers: true } },
      },
      orderBy: terms.length > 0 ? [{ createdAt: "desc" }] : [{ followers: { _count: "desc" } }],
      take: PEOPLE_LIMIT,
    }),
  ]);

  const peopleIds = people.map((p) => p.id);
  const [profileImageUrls, verifiedIds, iFollow] = await Promise.all([
    getLatestProfileImageUrls(peopleIds),
    getApprovedVerificationUserIds(peopleIds),
    prisma.follow.findMany({
      where: { followerId: viewerId, followingId: { in: peopleIds } },
      select: { followingId: true },
    }),
  ]);
  const iFollowSet = new Set(iFollow.map((f) => f.followingId));

  const sortedCourses = terms.length === 0
    ? [...courses].sort((left, right) => {
        const leftMatch = levelId && left.levelId === levelId ? 1 : 0;
        const rightMatch = levelId && right.levelId === levelId ? 1 : 0;
        if (leftMatch !== rightMatch) return rightMatch - leftMatch;
        return left.code.localeCompare(right.code);
      })
    : courses;

  return {
    people: people.map((person) => ({
      id: person.id,
      name: [person.firstName, person.lastName].filter(Boolean).join(" ") || "Studora user",
      username: person.username,
      imageUrl: getResolvedProfileImageUrl({
        fallbackUrl: person.imageUrl,
        latestImageUrls: profileImageUrls,
        userId: person.id,
      }),
      university: person.studentProfile?.university?.name ?? null,
      universityShortName: person.studentProfile?.university?.shortName ?? null,
      department: person.studentProfile?.department?.name ?? null,
      level: person.studentProfile?.level?.name ?? null,
      isVerified: verifiedIds.has(person.id),
      followerCount: person._count.followers,
      isFollowedByMe: iFollowSet.has(person.id),
    })),
    resources: resources.map((resource) => {
      const file = resource.files[0];
      return {
        id: resource.id,
        title: file?.fileName ?? resource.title,
        type: resource.type,
        fileType: getFileType(file?.fileName, file?.mimeType),
        courseCode: resource.course?.code ?? null,
        courseTitle: resource.course?.title ?? null,
        department: resource.course?.department?.name ?? null,
        authorName: [resource.author?.firstName, resource.author?.lastName].filter(Boolean).join(" ") || "Studora Library",
        authorImageUrl: resource.author?.imageUrl ?? null,
        views: resource.viewCount,
        downloads: resource.downloadCount,
        bookmarks: resource.bookmarkCount,
        createdAt: (resource.publishedAt ?? resource.createdAt).toISOString(),
      };
    }),
    courses: sortedCourses.map((course) => ({
      id: course.id,
      code: course.code,
      title: course.title,
      department: course.department?.name ?? null,
      level: course.level?.name ?? null,
      resourceCount: course._count.resources,
      enrollmentCount: course._count.enrollments,
    })),
  };
}
