import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { StudentCoursesClient } from "../_components/student-courses-client";
export const dynamic = "force-dynamic";
export default async function CoursesPage({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const [user, query] = await Promise.all([requireStudentUser(), searchParams]);
  const universityId = user.studentProfile?.universityId;
  const [courses, levels] = await Promise.all([
    universityId ? prisma.course.findMany({ where: { universityId, isActive: true, deletedAt: null }, select: { id: true, code: true, title: true, semester: true, departmentId: true, level: { select: { name: true, code: true } } }, orderBy: [{ level: { rank: "asc" } }, { code: "asc" }, { id: "asc" }] }) : Promise.resolve([]),
    prisma.academicLevel.findMany({ select: { code: true, name: true }, orderBy: { rank: "asc" } }),
  ]);
  return <StudentCoursesClient courses={courses.map(course => ({ id: course.id, href: `/student/courses/${encodeURIComponent(course.code)}`, code: course.code, title: course.title, level: course.level?.name ?? "", levelCode: course.level?.code, semesterValue: course.semester, progress: 0, resources: 0 }))} levels={levels.map(level => ({ code: level.code, label: level.name }))} initialLevel={query.level ?? "all"} needsUniversity={!universityId} />;
}
