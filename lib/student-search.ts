import {
  ResourceType,
  UserRole,
  UserStatus,
  type Prisma,
} from "@/app/generated/prisma/client";
import type { StudentSearchPageData } from "@/app/(student)/student/_components/student-search-types";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { publishedResourceWhere, resourceVisibilityWhere } from "@/lib/resource-eligibility";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { cachedJson } from "@/lib/redis";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";

const COURSE_RESULT_LIMIT = 32;
const PEOPLE_RESULT_LIMIT = 50;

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

function authorName(author?: {
  firstName: string | null;
  lastName: string | null;
  email: string;
  username?: string | null;
} | null) {
  return (
    [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
    author?.username ||
    author?.email ||
    "Studora Library"
  );
}

function authorHandle(author?: {
  email: string;
  username?: string | null;
} | null) {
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
    .filter((term) => term.length >= 2)
    .slice(0, 6);
}

function textContains(term: string) {
  return { contains: term, mode: "insensitive" as const };
}

function getResourceSearchWhere(query: string): Prisma.ResourceWhereInput | undefined {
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

function getCourseSearchWhere(query: string): Prisma.CourseWhereInput | undefined {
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

function getPeopleSearchWhere(query: string): Prisma.UserWhereInput | undefined {
  const terms = getTerms(query);

  if (terms.length === 0) return undefined;

  return {
    AND: terms.map((term) => ({
      OR: [
        { firstName: textContains(term) },
        { lastName: textContains(term) },
        { username: textContains(term) },
        { email: textContains(term) },
        { studentProfile: { matricNumber: textContains(term) } },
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
}): Prisma.StudentProfileWhereInput | undefined {
  const matchers: Prisma.StudentProfileWhereInput[] = [
    ...(args.departmentId ? [{ departmentId: args.departmentId }] : []),
    ...(args.departmentCode
      ? [
          {
            department: {
              code: { equals: args.departmentCode, mode: "insensitive" as const },
            },
          },
        ]
      : []),
    ...(args.departmentName
      ? [
          {
            department: {
              name: { equals: args.departmentName, mode: "insensitive" as const },
            },
          },
          {
            department: {
              name: { contains: args.departmentName, mode: "insensitive" as const },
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

type ResourceRecord = Awaited<ReturnType<typeof getResources>>[number];

async function getResources({ departmentId, query, campusId, courseIds }: {
  departmentId?: string | null;
  query: string;
  campusId?: string;
  courseIds: string[];
}) {
  const searchWhere = getResourceSearchWhere(query);
  return prisma.resource.findMany({
    where: {
      AND: [publishedResourceWhere(), resourceVisibilityWhere(courseIds),
        ...(searchWhere ? [searchWhere] : []),
        ...(campusId ? [{ universityId: campusId }] : []),
        ...(departmentId ? [{ OR: [{ course: { departmentId } }, { courseId: null }] }] : []),
      ],
    },
    take: 120,
    include: {
      author: {
        select: {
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
        include: { uploadedDocument: { select: { thumbnailUrl: true } } },
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
    orderBy: [
      { viewCount: "desc" },
      { downloadCount: "desc" },
      { publishedAt: "desc" },
      { createdAt: "desc" },
    ],
  });
}

function sortResourcesForStudent(resources: ResourceRecord[], levelId?: string | null) {
  return [...resources].sort((left, right) => {
    const leftLevelMatch = levelId && left.course?.levelId === levelId ? 1 : 0;
    const rightLevelMatch = levelId && right.course?.levelId === levelId ? 1 : 0;

    if (leftLevelMatch !== rightLevelMatch) return rightLevelMatch - leftLevelMatch;

    const leftPublished = left.publishedAt ?? left.createdAt;
    const rightPublished = right.publishedAt ?? right.createdAt;

    return rightPublished.getTime() - leftPublished.getTime();
  });
}

export async function getStudentSearchData(
  query = "",
): Promise<StudentSearchPageData> {
  const user = await requireStudentUser();
  const studentProfile = user.studentProfile;
  const departmentId = studentProfile?.departmentId;
  const levelId = studentProfile?.levelId;
  const searchQuery = query.trim().slice(0, 160);
  const enrollments = await prisma.courseEnrollment.findMany({ where: { studentId: studentProfile?.id ?? "", status: "ACTIVE" }, select: { courseId: true } });

  return cachedJson({
    key: [
      user.id,
      studentProfile?.universityId ?? "no-university",
      departmentId ?? "no-department",
      levelId ?? "no-level",
      searchQuery.toLowerCase() || "empty",
    ].join(":"),
    scope: "student-search-v2",
    ttlSeconds: searchQuery ? 90 : 180,
    getFresh: () =>
      getStudentSearchDataFresh({
        departmentId,
        levelId,
        query: searchQuery,
        universityId: studentProfile?.universityId,
        courseIds: enrollments.map((item) => item.courseId),
      }),
  });
}

export async function getStudentSearchDataFresh({
  departmentId,
  levelId,
  query,
  universityId,
  campusId,
  courseIds,
}: {
  departmentId?: string | null;
  levelId?: string | null;
  query: string;
  universityId?: string | null;
  campusId?: string;
  courseIds: string[];
}): Promise<StudentSearchPageData> {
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

  const [resources, courses, people, universities] = await Promise.all([
    getResources({ departmentId, query: searchQuery, campusId, courseIds }),
    prisma.course.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        ...(departmentId ? { departmentId } : {}),
        universityId: campusId ?? universityId ?? "",
        ...(getCourseSearchWhere(searchQuery) ?? {}),
      },
      include: {
        department: { select: { name: true } },
        level: { select: { name: true } },
        _count: { select: { resources: true, enrollments: true } },
      },
      orderBy: [{ code: "asc" }],
      take: COURSE_RESULT_LIMIT,
    }),
    prisma.user.findMany({
      where: {
        role: UserRole.STUDENT,
        status: UserStatus.ACTIVE,
        deletedAt: null,
        studentProfile: campusId ? { is: { universityId: campusId, status: "ACTIVE" } } : peopleDepartmentMatcher
          ? {
              is: peopleDepartmentMatcher,
            }
          : {
              isNot: null,
            },
        ...(getPeopleSearchWhere(searchQuery) ?? {}),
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
      orderBy: [{ createdAt: "desc" }],
      take: PEOPLE_RESULT_LIMIT,
    }),
    prisma.institution.findMany({
      where: { isActive: true, deletedAt: null,
        ...(searchQuery ? { AND: searchQuery.split(/\s+/).filter(Boolean).slice(0, 6).map((term) => ({ OR: [{ name: textContains(term) }, { shortName: textContains(term) }, { city: textContains(term) }, { state: textContains(term) }] })) } : {}),
      },
      select: { id: true, name: true, shortName: true, logoUrl: true, city: true, state: true, country: true, isVerified: true },
      orderBy: { name: "asc" }, take: 40,
    }),
  ]);

  const sortedResources = sortResourcesForStudent(resources, levelId);
  const peopleIds = people.map((person) => person.id);
  const [verifiedPeopleIds, profileImageUrls] = await Promise.all([
    getApprovedVerificationUserIds(peopleIds),
    getLatestProfileImageUrls(peopleIds),
  ]);

  return {
    universities: universities.map((university) => ({ ...university, location: [university.city, university.state, university.country].filter(Boolean).join(", ") })),
    resources: sortedResources.map((resource) => {
      const file = resource.files[0];
      const name =
        resource.author || !resource.sourceName
          ? authorName(resource.author)
          : resource.sourceName;

      return {
        id: resource.id,
        href: `/student/post/${resource.id}`,
        thumbnailUrl: resource.thumbnailUrl ?? file?.uploadedDocument?.thumbnailUrl ?? null,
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
        handle: resource.author ? authorHandle(resource.author) : "@studora",
        uploadedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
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
    courses: courses
      .sort((left, right) => {
        const leftLevelMatch = levelId && left.levelId === levelId ? 1 : 0;
        const rightLevelMatch = levelId && right.levelId === levelId ? 1 : 0;

        if (leftLevelMatch !== rightLevelMatch) {
          return rightLevelMatch - leftLevelMatch;
        }

        return left.code.localeCompare(right.code);
      })
      .map((course) => ({
        id: course.id,
        href: course.universityId === universityId ? `/student/courses/${normalizeCourseCode(course.code)}` : `/student/university/${course.universityId}?tab=resources&q=${encodeURIComponent(course.code)}`,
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
      const department = person.studentProfile?.department?.name ?? "Contributor";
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
}
