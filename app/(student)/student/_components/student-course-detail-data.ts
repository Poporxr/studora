import { ResourceType, type Prisma } from "@/app/generated/prisma/client";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getStudentCourseIds, studentResourceFileProxyUrl } from "@/lib/student-resource-access";
import { publishedResourceWhere, resourceVisibilityWhere } from "@/lib/resource-eligibility";
import { normalizeCourseCode } from "@/lib/course-code-policy";
import type { StudentCourseDetail } from "./student-course-data";

const resourceSelect = {
 id: true, title: true, type: true, description: true, thumbnailUrl: true,
 downloadCount: true, viewCount: true, bookmarkCount: true, createdAt: true, publishedAt: true,
 author: { select: { firstName: true, lastName: true } },
 files: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { pageCount: true, sizeBytes: true, mimeType: true, uploadedDocument: { select: { thumbnailUrl: true } } } },
} satisfies Prisma.ResourceSelect;
function label(value: string | null) { return value ? value.toLowerCase().split("_").map(word => word[0].toUpperCase() + word.slice(1)).join(" ") : "Post"; }
function mapResource(resource: Prisma.ResourceGetPayload<{ select: typeof resourceSelect }>) {
 const file = resource.files[0];
 return { id: resource.id, title: resource.title, label: label(resource.type), description: resource.description ?? undefined, author: [resource.author?.firstName, resource.author?.lastName].filter(Boolean).join(" ") || "Studora", thumbnailUrl: resource.thumbnailUrl ?? file?.uploadedDocument?.thumbnailUrl, pages: file?.pageCount, addedAt: (resource.publishedAt ?? resource.createdAt).toLocaleDateString("en-GB"), downloads: `${resource.downloadCount} downloads`, downloadCount: resource.downloadCount, bookmarkCount: resource.bookmarkCount, viewCount: resource.viewCount, size: file?.sizeBytes ? `${(file.sizeBytes / 1024 / 1024).toFixed(1)} MB` : "", fileUrl: file ? studentResourceFileProxyUrl(resource.id) : undefined, downloadUrl: file ? studentResourceFileProxyUrl(resource.id, true) : undefined };
}
async function courseContext(code: string) {
 const user = await requireStudentUser();
 if (!user.studentProfile?.universityId) return null;
 const course = await prisma.course.findFirst({ where: { universityId: user.studentProfile.universityId, code: { equals: normalizeCourseCode(code), mode: "insensitive" }, isActive: true, deletedAt: null }, select: { id: true, code: true, title: true, description: true, semester: true, department: { select: { name: true } }, level: { select: { name: true } } } });
 if (!course) return null;
 const courseIds = await getStudentCourseIds(user);
 const where: Prisma.ResourceWhereInput = { courseId: course.id, AND: [publishedResourceWhere(), resourceVisibilityWhere(courseIds)] };
 return { user, course, where };
}
export async function getStudentCourseDetail(code: string): Promise<StudentCourseDetail | null> {
 const context = await courseContext(code);
 if (!context) return null;
 const { course, where } = context;
 const [resources, total, contributions] = await Promise.all([
  prisma.resource.findMany({ where, select: resourceSelect, orderBy: [{ bookmarkCount: "desc" }, { viewCount: "desc" }, { id: "asc" }], take: 5 }),
  prisma.resource.count({ where }),
  prisma.resource.groupBy({ by: ["authorId"], where: { ...where, authorId: { not: null } }, _count: { _all: true }, orderBy: { _count: { authorId: "desc" } }, take: 10 }),
 ]);
 const ids = contributions.flatMap(item => item.authorId ? [item.authorId] : []);
 const authors = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true, imageUrl: true } }) : [];
 return { id: course.id, code: course.code, title: course.title, description: course.description, level: course.level?.name ?? "", lecturer: course.department?.name ?? "", students: "", semester: course.semester === 2 ? "Second" : "First", filters: [], notesFound: `${total} resources`, resources: resources.map(mapResource), bookmarks: [], contributors: contributions.flatMap(item => { const author = authors.find(author => author.id === item.authorId); return author ? [{ id: author.id, name: [author.firstName, author.lastName].filter(Boolean).join(" ") || "Studora student", imageUrl: author.imageUrl, contributions: item._count._all }] : []; }) };
}
export async function getStudentCourseResources(code: string, query: { q?: string; type?: string; page?: string }) {
 const context = await courseContext(code);
 if (!context) return null;
 const { course, where, user } = context;
 const search = query.q?.trim().slice(0, 100) ?? "";
 const type = Object.values(ResourceType).find(value => value === query.type);
 const filtered: Prisma.ResourceWhereInput = { ...where, ...(type ? { type } : query.type === "post" ? { type: null } : {}), ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { author: { firstName: { contains: search, mode: "insensitive" } } }, { author: { lastName: { contains: search, mode: "insensitive" } } }] } : {}) };
 const [count, types] = await Promise.all([prisma.resource.count({ where: filtered }), prisma.resource.groupBy({ by: ["type"], where, _count: { _all: true } })]);
 const pages = Math.max(1, Math.ceil(count / 20));
 const requestedPage = Number(query.page);
 const page = Number.isInteger(requestedPage) ? Math.min(pages, Math.max(1, requestedPage)) : 1;
 const resources = await prisma.resource.findMany({ where: filtered, select: { ...resourceSelect, bookmarks: { where: { userId: user.id }, select: { id: true }, take: 1 } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * 20, take: 20 });
 return { code: course.code, title: course.title, search, activeType: type ?? (query.type === "post" ? "post" : "all"), page, pages, count, types: types.map(item => ({ value: item.type ?? "post", label: label(item.type), count: item._count._all })), resources: resources.map(item => ({ ...mapResource(item), isBookmarked: item.bookmarks.length > 0 })) };
}
