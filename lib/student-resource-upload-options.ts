import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export type StudentResourceUploadCourseOption = {
  id: string;
  label: string;
  semester: number | null;
};

export async function getStudentResourceUploadOptionsForUser(
  user: Awaited<ReturnType<typeof requireStudentUser>>,
) {
  const profile = user.studentProfile;

  if (!profile?.universityId) {
    return { courses: [] };
  }

  const courses = await prisma.course.findMany({
    where: {
      deletedAt: null,
      departmentId: profile.departmentId ?? undefined,
      isActive: true,
      universityId: profile.universityId,
    },
    select: {
      code: true,
      id: true,
      semester: true,
      title: true,
    },
    orderBy: [{ level: { rank: "asc" } }, { semester: "asc" }, { code: "asc" }],
  });

  return {
    courses: courses.map((course) => ({
      id: course.id,
      label: `${course.code} - ${course.title}`,
      semester: course.semester,
    })),
  };
}

export async function getStudentResourceUploadOptions() {
  const user = await requireStudentUser();

  return getStudentResourceUploadOptionsForUser(user);
}
