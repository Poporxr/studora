import prisma from "@/lib/prisma";
import { requireStudentUser } from "@/lib/auth/current-user";
import { InstitutionType } from "@/app/generated/prisma/client";
import { StudentOnboardingClient } from "./onboarding-client";

export const revalidate = 0;

async function getOnboardingData() {
  try {
    // Faculties, their departments, and academic levels are global/shared
    // across institutions (Nigerian curricula are standardized nationally),
    // so they're fetched once and attached to every institution below.
    const [institutions, faculties, academicLevels] = await Promise.all([
      prisma.institution.findMany({
        where: {
          deletedAt: null,
          isActive: true,
        },
        orderBy: [{ type: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          shortName: true,
          type: true,
          ownership: true,
          state: true,
          city: true,
          academicTerms: {
            orderBy: [{ isCurrent: "desc" }, { session: "desc" }, { semester: "asc" }],
            select: {
              id: true,
              name: true,
              session: true,
              semester: true,
              isCurrent: true,
            },
          },
        },
      }),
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
    ]);

    return {
      error: null,
      institutionTypes: [
        { label: "Universities", value: InstitutionType.UNIVERSITY },
        { label: "Polytechnics", value: InstitutionType.POLYTECHNIC },
        { label: "Colleges of Education", value: InstitutionType.COLLEGE_OF_EDUCATION },
      ],
      institutions: institutions.map((institution) => ({
        ...institution,
        faculties,
        academicLevels,
      })),
    };
  } catch (error) {
    console.error("Failed to load onboarding academic catalog", error);

    return {
      error: "We could not load the academic catalog. Please check the production database configuration and migrations.",
      institutionTypes: [
        { label: "Universities", value: InstitutionType.UNIVERSITY },
        { label: "Polytechnics", value: InstitutionType.POLYTECHNIC },
        { label: "Colleges of Education", value: InstitutionType.COLLEGE_OF_EDUCATION },
      ],
      institutions: [],
    };
  }
}

export default async function StudentOnboardingPage() {
  const [user, onboardingData] = await Promise.all([
    requireStudentUser(),
    getOnboardingData(),
  ]);
  const selectedInstitution = user.studentProfile?.universityId
    ? onboardingData.institutions.find(
        (institution) => institution.id === user.studentProfile?.universityId,
      )
    : null;
  const unsafeMetadata =
    (user.metadata as { unsafe?: Record<string, unknown> } | null)?.unsafe ?? {};
  const existingMatric =
    (typeof unsafeMetadata.matricNumber === "string" && unsafeMetadata.matricNumber) ||
    (typeof unsafeMetadata.matno === "string" && unsafeMetadata.matno) ||
    user.studentProfile?.matricNumber ||
    "";
  const needsProfileBasics = !existingMatric;
  const initialType =
    selectedInstitution?.type ??
    onboardingData.institutions.find(
      (institution) => institution.type === InstitutionType.UNIVERSITY,
    )?.type ??
    onboardingData.institutionTypes[0]?.value ??
    InstitutionType.UNIVERSITY;

  return (
    <StudentOnboardingClient
      data={onboardingData}
      initialSelection={{
        institutionType: initialType,
        institutionId: user.studentProfile?.universityId ?? "",
        departmentId: user.studentProfile?.departmentId ?? "",
        facultyId: user.studentProfile?.facultyId ?? "",
        levelId: user.studentProfile?.levelId ?? "",
        currentTermId: user.studentProfile?.currentTermId ?? "",
      }}
      needsProfileBasics={needsProfileBasics}
      initialFirstName={user.firstName ?? ""}
      initialLastName={user.lastName ?? ""}
    />
  );
}
