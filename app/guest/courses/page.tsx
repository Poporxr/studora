import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { publishedResourceWhere } from "@/lib/resource-eligibility";
import { StudentMobileCourseCard } from "@/app/(student)/student/_components/student-mobile-course-card";
import { StudentMobileBottomNav } from "@/app/(student)/student/_components/student-mobile-bottom-nav";
import { StudentAccountDrawerProvider } from "@/app/(student)/student/_components/student-account-drawer";

export default async function GuestCoursesPage() {
  if ((await auth()).userId) redirect("/student/courses");
  const courses = await prisma.course.findMany({
    where: { isActive: true, deletedAt: null, resources: { some: { AND: [publishedResourceWhere(), { visibility: { in: ["PUBLIC", "STUDENTS_ONLY"] } }] } } },
    select: { id: true, code: true, title: true, semester: true, university: { select: { name: true } } },
    orderBy: [{ code: "asc" }, { id: "asc" }],
    take: 12,
  });
  return <main className="mx-auto min-h-dvh w-full max-w-2xl bg-[var(--student-bg)] pb-24 text-[var(--student-text)]">
    <StudentAccountDrawerProvider guest>
    <div className="space-y-2 px-3 py-3">
      <h1 className="pb-1 text-base font-bold">Explore courses</h1>
      {courses.map((course) => <StudentMobileCourseCard compact key={course.id} course={{ id: course.id, code: course.code, title: `${course.title} · ${course.university.name}`, semesterValue: course.semester, href: `/?course=${course.id}`, level: "", progress: 0, resources: 0 }} />)}
      <div data-guest-feed-end={courses.length ? "true" : undefined} className="py-5 text-center"><Link href="/login" className="inline-flex min-h-10 items-center text-sm font-semibold text-[#1d9bf0]">Explore more courses</Link></div>
    </div>
    <StudentMobileBottomNav guest />
    </StudentAccountDrawerProvider>
  </main>;
}
