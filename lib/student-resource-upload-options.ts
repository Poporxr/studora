import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";

export type StudentResourceUploadCourseOption = {
  code: string;
  id: string;
  isVerified: boolean;
  label: string;
  semester: number | null;
  title: string;
};

export async function getStudentResourceUploadOptionsForUser(
  user: Awaited<ReturnType<typeof requireStudentUser>>,
) {
  const profile = user.studentProfile;

  if (!profile?.universityId) {
    return { courses: [] };
  }

  const departmentId = profile.departmentId;

  const courses = await prisma.course.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      universityId: profile.universityId,
    },
    select: {
      code: true,
      id: true,
      isVerified: true,
      semester: true,
      title: true,
      departmentId: true,
    },
    orderBy: [{ level: { rank: "asc" } }, { semester: "asc" }, { code: "asc" }],
    take: 150,
  });

  function departmentTier(courseDepartmentId: string | null) {
    if (departmentId && courseDepartmentId === departmentId) return 0;
    if (!courseDepartmentId) return 1;
    return 2;
  }

  return {
    courses: courses
      .slice()
      .sort((a, b) => departmentTier(a.departmentId) - departmentTier(b.departmentId))
      .slice(0, 50)
      .map((course) => ({
      code: course.code,
      id: course.id,
      isVerified: course.isVerified,
      label: `${course.code} - ${course.title}`,
      semester: course.semester,
      title: course.title,
    })),
  };
}

export async function getStudentResourceUploadOptions() {
  const user = await requireStudentUser();

  return getStudentResourceUploadOptionsForUser(user);
}
