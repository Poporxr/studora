import {
  ResourceType,
  UserRole,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import type { StudentSearchPageData } from "@/app/(student)/student/_components/student-search-types";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  publishedResourceWhere,
  resourceVisibilityWhere,
} from "@/lib/resource-eligibility";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { getDiscoveryPage } from "@/lib/discovery-pagination";
import type {
  DiscoveryCategory,
  DiscoveryMode,
} from "@/app/(student)/student/_components/student-search-types";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

function formatResourceType(type: ResourceType) {
  const labels: Record<ResourceType, string> = {
    [ResourceType.LECTURE_NOTE]: "Lecture Notes",
    [ResourceType.STUDENT_NOTE]: "Student Notes",
    [ResourceType.PAST_QUESTION]: "Past Questions",
    [ResourceType.PAST_QUESTION_SOLUTION]: "Past Questions",
    [ResourceType.SLIDE]: "Slides",
    [ResourceType.CODE_TEMPLATE]: "Code Template",
    [ResourceType.CHEAT_SHEET]: "Cheat Sheet",
    [ResourceType.TEXTBOOK]: "Textbook",
    [ResourceType.HANDOUT]: "Handout",
    [ResourceType.LAB_MANUAL]: "Lab Manual",
    [ResourceType.ASSIGNMENT]: "Assignment",
    [ResourceType.ASSIGNMENT_SOLUTION]: "Assignment Solution",
    [ResourceType.OTHER]: "Resource",
  };

  return labels[type];
}

function formatCompactNumber(value: number) {
  if (value < 1000) return value.toLocaleString();

  const units = [
    { value: 1_000_000, suffix: "M" },
    { value: 1_000, suffix: "K" },
  ];
  const unit = units.find((item) => value >= item.value);

  if (!unit) return value.toLocaleString();

  const compactValue = value / unit.value;
  const formatted =
    compactValue >= 10 || Number.isInteger(compactValue)
      ? compactValue.toFixed(0)
      : compactValue.toFixed(1);

  return `${formatted.replace(/\.0$/, "")}${unit.suffix}`;
}

function formatFileSize(sizeBytes: number | null | undefined) {
  if (!sizeBytes) return "File size N/A";

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function normalizeCourseCode(code: string) {
  return code.replace(/[^a-zA-Z0-9]/g, "");
}

function authorName(
  author?: {
    firstName: string | null;
    lastName: string | null;
    email: string;
    username?: string | null;
  } | null,
) {
  return (
    [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
    author?.username ||
    author?.email ||
    "Studora Library"
  );
}

function authorHandle(
  author?: {
    email: string;
    username?: string | null;
  } | null,
) {
  if (author?.username) return `@${author.username}`;

  const emailHandle = author?.email.split("@")[0];
  return emailHandle ? `@${emailHandle}` : "@studora";
}

function getFileType(fileName?: string | null, mimeType?: string | null) {
  const extension = fileName?.split(".").pop()?.toUpperCase();

  if (extension && extension.length <= 5) return extension;
  if (mimeType?.includes("pdf")) return "PDF";

  return "FILE";
}

function getInitials(value: string) {
  const parts = value.split(/[\s_-]+/).filter(Boolean);

  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getTerms(query: string) {
  return query
    .trim()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 1)
    .slice(0, 6);
}

function textContains(term: string) {
  return { contains: term, mode: "insensitive" as const };
}

function getResourceSearchWhere(
  query: string,
): Prisma.ResourceWhereInput | undefined {
  const terms = getTerms(query);

  if (terms.length === 0) return undefined;

  return {
    AND: terms.map((term) => ({
      OR: [
        { title: textContains(term) },
        { description: textContains(term) },
        { sourceName: textContains(term) },
        { tags: { has: term } },
        { course: { code: textContains(term) } },
        { course: { title: textContains(term) } },
        { course: { department: { name: textContains(term) } } },
        { course: { level: { name: textContains(term) } } },
        { author: { firstName: textContains(term) } },
        { author: { lastName: textContains(term) } },
        { author: { username: textContains(term) } },
        { author: { email: textContains(term) } },
        { files: { some: { fileName: textContains(term) } } },
        { files: { some: { label: textContains(term) } } },
      ],
    })),
  };
}

function getCourseSearchWhere(
  query: string,
): Prisma.CourseWhereInput | undefined {
  const terms = getTerms(query);

  if (terms.length === 0) return undefined;

  return {
    AND: terms.map((term) => ({
      OR: [
        { code: textContains(term) },
        { title: textContains(term) },
        { description: textContains(term) },
        { department: { name: textContains(term) } },
        { level: { name: textContains(term) } },
      ],
    })),
  };
}

function getPeopleSearchWhere(
  query: string,
): Prisma.UserWhereInput | undefined {
  const terms = getTerms(query);

  if (terms.length === 0) return undefined;

  return {
    AND: terms.map((term) => ({
      OR: [
        { firstName: textContains(term) },
        { lastName: textContains(term) },
        { username: textContains(term) },
        { email: textContains(term) },
        { studentProfile: { university: { name: textContains(term) } } },
        { studentProfile: { university: { shortName: textContains(term) } } },
        { studentProfile: { department: { name: textContains(term) } } },
        { studentProfile: { department: { code: textContains(term) } } },
      ],
    })),
  };
}

function getDepartmentMatcher(args: {
  departmentId?: string | null;
  departmentCode?: string | null;
  departmentName?: string | null;
}) {
  const matchers = [
    ...(args.departmentId ? [{ departmentId: args.departmentId }] : []),
    ...(args.departmentCode
      ? [
          {
            department: {
              code: {
                equals: args.departmentCode,
                mode: "insensitive" as const,
              },
            },
          },
        ]
      : []),
    ...(args.departmentName
      ? [
          {
            department: {
              name: {
                equals: args.departmentName,
                mode: "insensitive" as const,
              },
            },
          },
          {
            department: {
              name: {
                contains: args.departmentName,
                mode: "insensitive" as const,
              },
            },
          },
        ]
      : []),
  ];

  if (matchers.length === 0) {
    return undefined;
  }

  return { OR: matchers };
}

async function getResources({
  query,
  campusId,
  courseIds,
  scope,
  skip,
  take,
  category,
  mode,
}: {
  query: string;
  campusId?: string;
  courseIds: string[];
  scope: Prisma.ResourceWhereInput;
  skip: number;
  take: number;
  category: "resources" | "posts";
  mode: DiscoveryMode;
}) {
  const searchWhere = getResourceSearchWhere(query);
  return prisma.resource.findMany({
    where: {
      AND: [
        publishedResourceWhere(),
        resourceVisibilityWhere(courseIds),
        ...(searchWhere ? [searchWhere] : []),
        ...(campusId ? [{ universityId: campusId }] : []),
        scope,
        { kind: category === "resources" ? "RESOURCE" : { not: "RESOURCE" } },
      ],
    },
    skip,
    take,
    include: {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          imageUrl: true,
          username: true,
        },
      },
      course: {
        select: {
          code: true,
          title: true,
          levelId: true,
          department: { select: { name: true } },
          level: { select: { name: true } },
        },
      },
      university: { select: { id: true, name: true, shortName: true } },
      files: {
        include: {
          uploadedDocument: {
            select: {
              thumbnailUrl: true,
              previewPages: {
                select: {
                  imageUrl: true,
                  width: true,
                  height: true,
                  pageNumber: true,
                },
                orderBy: { pageNumber: "asc" },
                take: 10,
              },
            },
          },
        },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
    orderBy:
      mode === "trending"
        ? [{ viewCount: "desc" }, { downloadCount: "desc" }, { id: "asc" }]
        : [{ createdAt: "desc" }, { id: "asc" }],
  });
}

export type DiscoveryOptions = {
  category?: DiscoveryCategory;
  cursor?: string | null;
  mode?: DiscoveryMode;
  campusId?: string;
  excludeFollowing?: boolean;
};

export async function getStudentSearchData(
  query = "",
  options: DiscoveryOptions = {},
): Promise<StudentSearchPageData> {
  const user = await requireStudentUser();
  const profile = user.studentProfile;
  const enrollments = profile
    ? await prisma.courseEnrollment.findMany({
        where: { studentProfileId: profile.id, status: "ACTIVE" },
        select: { courseId: true },
      })
    : [];
  return getStudentSearchDataFresh({
    query: query.trim().slice(0, 160),
    departmentId: profile?.departmentId,
    universityId: profile?.universityId,
    viewerId: user.id,
    courseIds: enrollments.map((item) => item.courseId),
    ...options,
    campusId:
      options.mode === "university"
        ? (profile?.universityId ?? "00000000-0000-0000-0000-000000000000")
        : options.campusId,
  });
}

export async function getStudentSearchDataFresh({
  departmentId,
  query,
  universityId,
  campusId,
  courseIds,
  viewerId,
  category,
  cursor,
  mode = "for-you",
  excludeFollowing = false,
}: {
  departmentId?: string | null;
  query: string;
  universityId?: string | null;
  campusId?: string;
  courseIds: string[];
  viewerId?: string;
  levelId?: string | null;
} & DiscoveryOptions): Promise<StudentSearchPageData> {
  const searchQuery = query;
  const studentDepartment = departmentId
    ? await prisma.department.findUnique({
        where: { id: departmentId },
        select: {
          code: true,
          name: true,
        },
      })
    : null;
  const peopleDepartmentMatcher = getDepartmentMatcher({
    departmentId,
    departmentCode: studentDepartment?.code,
    departmentName: studentDepartment?.name,
  });

  const sameDepartment: Prisma.CourseWhereInput = peopleDepartmentMatcher ?? {
    id: { in: [] },
  };
  const sameUniversity: Prisma.CourseWhereInput = universityId
    ? { universityId }
    : { id: { in: [] } };
  const courseScopes: Prisma.CourseWhereInput[] = [
    { AND: [sameDepartment, sameUniversity] },
    { AND: [sameDepartment, { NOT: sameUniversity }] },
    { AND: [sameUniversity, { NOT: sameDepartment }] },
    { NOT: { OR: [sameDepartment, sameUniversity] } },
  ];
  const resourceDepartment: Prisma.ResourceWhereInput = {
    OR: [
      { course: sameDepartment },
      ...(peopleDepartmentMatcher
        ? [
            {
              AND: [
                { courseId: null },
                { author: { studentProfile: { is: peopleDepartmentMatcher } } },
              ],
            },
          ]
        : []),
    ],
  };
  const resourceUniversity: Prisma.ResourceWhereInput = universityId
    ? { universityId }
    : { id: { in: [] } };
  const resourceScopes: Prisma.ResourceWhereInput[] = [
    { AND: [resourceDepartment, resourceUniversity] },
    { AND: [resourceDepartment, { NOT: resourceUniversity }] },
    { AND: [resourceUniversity, { NOT: resourceDepartment }] },
    { NOT: { OR: [resourceDepartment, resourceUniversity] } },
  ];
  const personDepartment: Prisma.UserWhereInput = peopleDepartmentMatcher
    ? { studentProfile: { is: peopleDepartmentMatcher } }
    : { id: { in: [] } };
  const personUniversity: Prisma.UserWhereInput = universityId
    ? { studentProfile: { is: { universityId } } }
    : { id: { in: [] } };
  const peopleScopes: Prisma.UserWhereInput[] = [
    { AND: [personDepartment, personUniversity] },
    { AND: [personDepartment, { NOT: personUniversity }] },
    { AND: [personUniversity, { NOT: personDepartment }] },
    { NOT: { OR: [personDepartment, personUniversity] } },
  ];
  const universityDepartment: Prisma.InstitutionWhereInput =
    peopleDepartmentMatcher
      ? { universityDepartments: { some: peopleDepartmentMatcher } }
      : { id: { in: [] } };
  const ownInstitution: Prisma.InstitutionWhereInput = {
    id: universityId ?? "00000000-0000-0000-0000-000000000000",
  };
  const universityScopes: Prisma.InstitutionWhereInput[] = [
    { AND: [universityDepartment, ownInstitution] },
    { AND: [universityDepartment, { NOT: ownInstitution }] },
    { AND: [ownInstitution, { NOT: universityDepartment }] },
    { NOT: { OR: [universityDepartment, ownInstitution] } },
  ];
  const [resourcePage, postPage, coursePage, peoplePage, universityPage] =
    await Promise.all([
      getDiscoveryPage(
        (rank, skip, take) =>
          category && category !== "resources"
            ? Promise.resolve([])
            : getResources({
                query,
                campusId,
                courseIds,
                scope: resourceScopes[rank],
                skip,
                take,
                category: "resources",
                mode,
              }),
        category === "resources" ? cursor : null,
      ),
      getDiscoveryPage(
        (rank, skip, take) =>
          category && category !== "posts"
            ? Promise.resolve([])
            : getResources({
                query,
                campusId,
                courseIds,
                scope: resourceScopes[rank],
                skip,
                take,
                category: "posts",
                mode,
              }),
        category === "posts" ? cursor : null,
      ),
      getDiscoveryPage(
        (rank, skip, take) =>
          category && category !== "courses"
            ? Promise.resolve([])
            : prisma.course.findMany({
                where: {
                  isActive: true,
                  deletedAt: null,
                  ...(campusId ? { universityId: campusId } : {}),
                  AND: [
                    courseScopes[rank],
                    getCourseSearchWhere(searchQuery) ?? {},
                  ],
                },
                include: {
                  department: { select: { name: true } },
                  level: { select: { name: true } },
                  _count: { select: { resources: true, enrollments: true } },
                },
                orderBy:
                  mode === "trending"
                    ? [{ usageCount: "desc" }, { id: "asc" }]
                    : [{ code: "asc" }, { id: "asc" }],
                skip,
                take,
              }),
        category === "courses" ? cursor : null,
      ),
      getDiscoveryPage(
        (rank, skip, take) =>
          category && category !== "people"
            ? Promise.resolve([])
            : prisma.user.findMany({
                where: {
                  role: UserRole.STUDENT,
                  status: UserStatus.ACTIVE,
                  deletedAt: null,
                  studentProfile: {
                    is: {
                      status: "ACTIVE",
                      ...(campusId ? { universityId: campusId } : {}),
                    },
                  },
                  ...(viewerId ? { id: { not: viewerId } } : {}),
                  ...(excludeFollowing && viewerId
                    ? { followers: { none: { followerId: viewerId } } }
                    : {}),
                  AND: [
                    peopleScopes[rank],
                    getPeopleSearchWhere(searchQuery) ?? {},
                  ],
                },
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  imageUrl: true,
                  lastName: true,
                  username: true,
                  studentProfile: {
                    select: {
                      university: {
                        select: {
                          id: true,
                          name: true,
                          shortName: true,
                        },
                      },
                      department: { select: { name: true } },
                      level: { select: { name: true } },
                    },
                  },
                  _count: {
                    select: {
                      authoredResources: true,
                    },
                  },
                },
                orderBy:
                  mode === "trending"
                    ? [{ followers: { _count: "desc" } }, { id: "asc" }]
                    : [{ createdAt: "desc" }, { id: "asc" }],
                skip,
                take,
              }),
        category === "people" ? cursor : null,
      ),
      getDiscoveryPage(
        (rank, skip, take) =>
          campusId || (category && category !== "universities")
            ? Promise.resolve([])
            : prisma.institution.findMany({
                where: {
                  isActive: true,
                  deletedAt: null,
                  AND: [universityScopes[rank]],
                  ...(searchQuery
                    ? {
                        AND: [
                          universityScopes[rank],
                          ...searchQuery
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 6)
                            .map((term) => ({
                              OR: [
                                { name: textContains(term) },
                                { shortName: textContains(term) },
                                { city: textContains(term) },
                                { state: textContains(term) },
                              ],
                            })),
                        ],
                      }
                    : {}),
                },
                select: {
                  id: true,
                  name: true,
                  shortName: true,
                  logoUrl: true,
                  city: true,
                  state: true,
                  country: true,
                  isVerified: true,
                },
                orderBy: [{ name: "asc" }, { id: "asc" }],
                skip,
                take,
              }),
        category === "universities" ? cursor : null,
        3,
      ),
    ]);

  const resources = [...resourcePage.items, ...postPage.items];
  const courses = coursePage.items;
  const people = peoplePage.items;
  const universities = universityPage.items;
  const peopleIds = people.map((person) => person.id);
  const authorIds = resources.flatMap((resource) =>
    resource.author ? [resource.author.id] : [],
  );
  const [verifiedPeopleIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(peopleIds),
    getLatestProfileImageUrls([...peopleIds, ...authorIds]),
  ]);

  const formatted = {
    universities: universities.map((university) => ({
      ...university,
      location: [university.city, university.state, university.country]
        .filter(Boolean)
        .join(", "),
    })),
    resources: resources.map((resource) => {
      const file = resource.files[0];
      const name =
        resource.author || !resource.sourceName
          ? authorName(resource.author)
          : resource.sourceName;

      return {
        id: resource.id,
        href: `/student/post/${resource.id}`,
        thumbnailUrl:
          resource.thumbnailUrl ?? file?.uploadedDocument?.thumbnailUrl ?? null,
        previewPages: file?.uploadedDocument?.previewPages ?? [],
        kind: resource.kind,
        universityId: resource.university.id,
        university: resource.university.shortName ?? resource.university.name,
        title: file?.fileName ?? resource.title,
        description:
          resource.description ??
          `Study material for ${resource.course?.code ?? "your department"}.`,
        type: resource.type ? formatResourceType(resource.type) : "Post",
        fileType: getFileType(file?.fileName, file?.mimeType),
        size: formatFileSize(file?.sizeBytes),
        pages: file?.pageCount ? `${file.pageCount} pages` : undefined,
        courseCode: resource.course?.code,
        courseTitle: resource.course?.title,
        department: resource.course?.department?.name ?? "Department Library",
        author: name,
        authorImageUrl: resource.author
          ? getResolvedProfileImageUrl({
              fallbackUrl: resource.author.imageUrl,
              latestImageUrls: profileImageUrls,
              userId: resource.author.id,
            })
          : null,
        authorHref: resource.author
          ? `/student/user-profile/${resource.author.id}`
          : undefined,
        handle: resource.author ? authorHandle(resource.author) : "@studora",
        uploadedAt: formatRelativeTime(
          resource.publishedAt ?? resource.createdAt,
        ),
        views: formatCompactNumber(resource.viewCount),
        downloads: formatCompactNumber(resource.downloadCount),
        bookmarks: formatCompactNumber(resource.bookmarkCount),
        tags: [
          resource.course?.code,
          resource.type ? formatResourceType(resource.type) : "Post",
          resource.course?.level?.name,
          ...resource.tags,
        ].filter(Boolean) as string[],
      };
    }),
    courses: courses.map((course) => ({
      id: course.id,
      href:
        course.universityId === universityId
          ? `/student/courses/${normalizeCourseCode(course.code)}`
          : `/student/university/${course.universityId}?tab=resources&q=${encodeURIComponent(course.code)}`,
      code: course.code,
      title: course.title,
      department: course.department?.name ?? "Department",
      level: course.level?.name,
      resources: course._count.resources,
      active: course._count.enrollments,
    })),
    people: people.map((person) => {
      const name = authorName(person);
      const level = person.studentProfile?.level?.name;
      const department =
        person.studentProfile?.department?.name ?? "Contributor";
      const university =
        person.studentProfile?.university?.shortName ??
        person.studentProfile?.university?.name ??
        "University";

      return {
        id: person.id,
        href: `/student/user-profile/${person.id}`,
        name,
        handle: authorHandle(person),
        department,
        level,
        university,
        universityId: person.studentProfile?.university?.id,
        meta: `${formatCompactNumber(person._count.authoredResources)} uploads`,
        avatar: getInitials(name),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: person.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: person.id,
        }),
        isVerified: verifiedPeopleIds.has(person.id),
      };
    }),
    trending: [
      { label: "Past Questions", count: "Department resources" },
      { label: "Lecture Notes", count: "Department resources" },
      { label: "Assignments", count: "Department resources" },
      { label: "Slides", count: "Department resources" },
    ],
    fallbackRecentSearches: [],
  };
  return {
    ...formatted,
    resources: formatted.resources.filter((item) => item.kind === "RESOURCE"),
    posts: formatted.resources.filter((item) => item.kind !== "RESOURCE"),
    nextCursors: {
      resources: resourcePage.nextCursor,
      posts: postPage.nextCursor,
      courses: coursePage.nextCursor,
      people: peoplePage.nextCursor,
      universities: universityPage.nextCursor,
    },
  };
}
