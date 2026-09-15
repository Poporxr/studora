import {
  ResourceStatus,
  ResourceType,
  ResourceVisibility,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { cachedJson } from "@/lib/redis";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

// Search is always global (every university/department) — these just cap
// how deep a single ranked pool goes so a request stays fast; the pool is
// cached as a whole (see `cachedJson` calls below) so paging through it via
// `offset`/`limit` after the first page is a cheap slice, not a re-query.
const RESOURCE_POOL_SIZE = 60;
const COURSE_POOL_SIZE = 60;
const PEOPLE_POOL_SIZE = 80;
const TOP_SLICE_SIZE = 8;
const CATEGORY_PAGE_SIZE = 20;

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
  subscriptionBadge: boolean;
  followerCount: number;
  isFollowedByMe: boolean;
};

export type MobileSearchResource = {
  id: string;
  title: string;
  type: ResourceType | null;
  fileType: string;
  fileUrl: string | null;
  mimeType: string | null;
  thumbnailUrl: string | null;
  courseCode: string | null;
  courseTitle: string | null;
  department: string | null;
  authorName: string;
  authorImageUrl: string | null;
  authorSubscriptionBadge: boolean;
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

export type MobileSearchCategory = "people" | "resources" | "courses";

export type MobileSearchCategoryPage<T> = {
  items: T[];
  nextOffset: number | null;
  isDone: boolean;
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

/** Stable sort: department matches float to the top, ties broken by each pool's own relevance order (array order is preserved otherwise — Array.sort is stable in V8/Node). */
function boostByDepartment<T>(items: T[], departmentId: string | null | undefined, matches: (item: T) => boolean): T[] {
  if (!departmentId) return items;
  return [...items].sort((left, right) => Number(matches(right)) - Number(matches(left)));
}

async function getResourcePool({
  departmentId,
  query,
}: {
  departmentId?: string | null;
  query: string;
}): Promise<MobileSearchResource[]> {
  return cachedJson({
    key: ["resources", departmentId ?? "no-department", query.toLowerCase() || "empty"].join(":"),
    scope: "mobile-search",
    ttlSeconds: query ? 45 : 120,
    getFresh: async () => {
      const terms = getTerms(query);
      const resources = await prisma.resource.findMany({
        where: {
          deletedAt: null,
          status: ResourceStatus.APPROVED,
          visibility: { in: [ResourceVisibility.PUBLIC, ResourceVisibility.STUDENTS_ONLY, ResourceVisibility.COURSE_ONLY] },
          course: { isActive: true, deletedAt: null },
          ...(getResourceSearchWhere(terms) ?? {}),
        },
        include: {
          author: { select: { id: true, firstName: true, lastName: true, imageUrl: true } },
          course: { select: { code: true, title: true, departmentId: true, department: { select: { name: true } } } },
          files: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
        orderBy: terms.length > 0
          ? [{ viewCount: "desc" }, { publishedAt: "desc" }]
          : [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: RESOURCE_POOL_SIZE,
      });

      const authorIds = resources.map((resource) => resource.author?.id).filter((id): id is string => Boolean(id));
      const [profileImageUrls, subscriptionBadgeIds] = await Promise.all([
        getLatestProfileImageUrls(authorIds),
        getProSubscriptionBadgeUserIds(authorIds),
      ]);
      const departmentByResourceId = new Map(resources.map((r) => [r.id, r.course?.departmentId ?? null]));
      const mapped = resources.map((resource) => {
        const file = resource.files[0];
        return {
          id: resource.id,
          title: file?.fileName ?? resource.title,
          type: resource.type,
          fileType: getFileType(file?.fileName, file?.mimeType),
          fileUrl: file?.url ?? null,
          mimeType: file?.mimeType ?? null,
          thumbnailUrl: resource.thumbnailUrl,
          courseCode: resource.course?.code ?? null,
          courseTitle: resource.course?.title ?? null,
          department: resource.course?.department?.name ?? null,
          authorName: [resource.author?.firstName, resource.author?.lastName].filter(Boolean).join(" ") || "Studora Library",
          authorImageUrl: resource.author
            ? getResolvedProfileImageUrl({
                fallbackUrl: resource.author.imageUrl,
                latestImageUrls: profileImageUrls,
                userId: resource.author.id,
              })
            : null,
          authorSubscriptionBadge: resource.author ? subscriptionBadgeIds.has(resource.author.id) : false,
          views: resource.viewCount,
          downloads: resource.downloadCount,
          bookmarks: resource.bookmarkCount,
          createdAt: (resource.publishedAt ?? resource.createdAt).toISOString(),
        };
      });

      return boostByDepartment(mapped, departmentId, (r) => departmentByResourceId.get(r.id) === departmentId);
    },
  });
}

async function getCoursePool({
  departmentId,
  levelId,
  query,
}: {
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
}): Promise<MobileSearchCourse[]> {
  return cachedJson({
    key: ["courses", departmentId ?? "no-department", levelId ?? "no-level", query.toLowerCase() || "empty"].join(":"),
    scope: "mobile-search",
    ttlSeconds: query ? 45 : 120,
    getFresh: async () => {
      const terms = getTerms(query);
      const courses = await prisma.course.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          ...(getCourseSearchWhere(terms) ?? {}),
        },
        include: {
          department: { select: { name: true } },
          level: { select: { name: true } },
          _count: { select: { resources: true, enrollments: true } },
        },
        orderBy: [{ code: "asc" }],
        take: COURSE_POOL_SIZE,
      });

      const boosted = boostByDepartment(courses, departmentId, (c) => c.departmentId === departmentId);
      const sorted = levelId
        ? [...boosted].sort((left, right) => {
            const leftDeptMatch = departmentId && left.departmentId === departmentId ? 1 : 0;
            const rightDeptMatch = departmentId && right.departmentId === departmentId ? 1 : 0;
            if (leftDeptMatch !== rightDeptMatch) return rightDeptMatch - leftDeptMatch;
            const leftLevelMatch = left.levelId === levelId ? 1 : 0;
            const rightLevelMatch = right.levelId === levelId ? 1 : 0;
            return rightLevelMatch - leftLevelMatch;
          })
        : boosted;

      return sorted.map((course) => ({
        id: course.id,
        code: course.code,
        title: course.title,
        department: course.department?.name ?? null,
        level: course.level?.name ?? null,
        resourceCount: course._count.resources,
        enrollmentCount: course._count.enrollments,
      }));
    },
  });
}

async function getPeoplePool({
  viewerId,
  departmentId,
  query,
}: {
  viewerId: string;
  departmentId?: string | null;
  query: string;
}): Promise<MobileSearchPerson[]> {
  return cachedJson({
    key: ["people", viewerId, departmentId ?? "no-department", query.toLowerCase() || "empty"].join(":"),
    ownerId: viewerId,
    scope: "mobile-search",
    ttlSeconds: query ? 45 : 120,
    getFresh: async () => {
      const terms = getTerms(query);
      const people = await prisma.user.findMany({
        where: {
          id: { not: viewerId },
          status: UserStatus.ACTIVE,
          deletedAt: null,
          studentProfile: { isNot: null },
          // Already-subscribed people don't need discovering again — they
          // surface via the Subscriptions list instead.
          followers: { none: { followerId: viewerId } },
          // Nor do people who already follow the viewer — showing someone's
          // own subscribers back to them as a "discover people" suggestion
          // is redundant, they already know each other.
          following: { none: { followingId: viewerId } },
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
              departmentId: true,
              university: { select: { name: true, shortName: true } },
              department: { select: { name: true } },
              level: { select: { name: true } },
            },
          },
          _count: { select: { followers: true } },
        },
        orderBy: terms.length > 0 ? [{ createdAt: "desc" }] : [{ followers: { _count: "desc" } }],
        take: PEOPLE_POOL_SIZE,
      });

      const peopleIds = people.map((p) => p.id);
      const [profileImageUrls, verifiedIds, subscriptionBadgeIds] = await Promise.all([
        getLatestProfileImageUrls(peopleIds),
        getApprovedVerificationUserIds(peopleIds),
        getProSubscriptionBadgeUserIds(peopleIds),
      ]);
      const departmentByPersonId = new Map(people.map((p) => [p.id, p.studentProfile?.departmentId ?? null]));

      const mapped = people.map((person) => ({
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
        subscriptionBadge: subscriptionBadgeIds.has(person.id),
        followerCount: person._count.followers,
        // Always false — the query above already excludes anyone the
        // viewer follows, so there's nothing left to look up here.
        isFollowedByMe: false,
      }));

      return boostByDepartment(mapped, departmentId, (p) => departmentByPersonId.get(p.id) === departmentId);
    },
  });
}

function slicePage<T>(pool: T[], offset: number, limit: number): MobileSearchCategoryPage<T> {
  const items = pool.slice(offset, offset + limit);
  const nextOffset = offset + items.length < pool.length ? offset + items.length : null;
  return { items, nextOffset, isDone: nextOffset === null };
}

/**
 * Small blended snapshot across all three categories — backs the search
 * tab's base screen (capped at 4 per section client-side) and the overlay's
 * "Top" tab. Global (no department hard-filter), department just boosts
 * ranking — see `boostByDepartment`.
 */
export async function getMobileSearchData(args: {
  viewerId: string;
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
}): Promise<MobileSearchData> {
  const query = args.query.trim();
  const [people, resources, courses] = await Promise.all([
    getPeoplePool({ viewerId: args.viewerId, departmentId: args.departmentId, query }),
    getResourcePool({ departmentId: args.departmentId, query }),
    getCoursePool({ departmentId: args.departmentId, levelId: args.levelId, query }),
  ]);

  return {
    people: people.slice(0, TOP_SLICE_SIZE),
    resources: resources.slice(0, TOP_SLICE_SIZE),
    courses: courses.slice(0, TOP_SLICE_SIZE),
  };
}

/** Paginated single-category results — backs the overlay's People/Resources/Courses tabs' infinite scroll. */
export async function getMobileSearchCategoryPage(args: {
  viewerId: string;
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
  category: MobileSearchCategory;
  offset: number;
  limit?: number;
}): Promise<MobileSearchCategoryPage<MobileSearchPerson | MobileSearchResource | MobileSearchCourse>> {
  const query = args.query.trim();
  const limit = Math.min(args.limit ?? CATEGORY_PAGE_SIZE, 50);

  if (args.category === "people") {
    const pool = await getPeoplePool({ viewerId: args.viewerId, departmentId: args.departmentId, query });
    return slicePage(pool, args.offset, limit);
  }
  if (args.category === "courses") {
    const pool = await getCoursePool({ departmentId: args.departmentId, levelId: args.levelId, query });
    return slicePage(pool, args.offset, limit);
  }
  const pool = await getResourcePool({ departmentId: args.departmentId, query });
  return slicePage(pool, args.offset, limit);
}
