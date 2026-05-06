import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireStudentUser } from "@/lib/auth/current-user";
import { StudentOnboardingClient } from "./onboarding-client";

export const revalidate = 0;

async function getOnboardingData() {
  const [faculties, levels, currentTerm] = await Promise.all([
    prisma.faculty.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        departments: {
          some: {
            deletedAt: null,
            isActive: true,
          },
        },
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        departments: {
          where: {
            deletedAt: null,
            isActive: true,
          },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.academicLevel.findMany({
      orderBy: { rank: "asc" },
      select: {
        id: true,
        name: true,
        rank: true,
      },
    }),
    prisma.academicTerm.findFirst({
      where: { isCurrent: true },
      select: {
        id: true,
        name: true,
        semester: true,
      },
    }),
  ]);

  return {
    currentTerm,
    faculties,
    levels,
    semesters: [
      { label: "First Semester", value: 1 },
      { label: "Second Semester", value: 2 },
    ],
  };
}

export default async function StudentOnboardingPage() {
  const [user, onboardingData] = await Promise.all([
    requireStudentUser(),
    getOnboardingData(),
  ]);

  if (onboardingData.faculties.length === 0 || onboardingData.levels.length === 0) {
    redirect("/student");
  }

  return (
    <StudentOnboardingClient
      data={onboardingData}
      initialSelection={{
        departmentId: user.studentProfile?.departmentId ?? "",
        facultyId: user.studentProfile?.facultyId ?? "",
        levelId: user.studentProfile?.levelId ?? "",
        semester: user.studentProfile?.semester ?? onboardingData.currentTerm?.semester ?? 1,
      }}
    />
  );
}
