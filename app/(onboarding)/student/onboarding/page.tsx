import prisma from "@/lib/prisma";
import { requireStudentUser } from "@/lib/auth/current-user";
import { StudentOnboardingClient } from "./onboarding-client";

export const revalidate = 0;

// Flat global catalog — mirrors the mobile /api/mobile/onboarding/catalog shape.
// Faculties and their departments are global/shared across every institution
// (Nigerian curricula are standardised nationally), so they're fetched once.
// Academic terms are NOT fetched here — the web endpoint now looks up the
// current term from the DB server-side (same as the mobile endpoint).
async function getOnboardingCatalog() {
  try {
    const [institutions, faculties, academicLevels] = await Promise.all([
      prisma.institution.findMany({
        where: { deletedAt: null, isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          shortName: true,
          type: true,
          ownership: true,
          state: true,
          city: true,
        },
      }),
      prisma.faculty.findMany({
        where: {
          deletedAt: null,
          isActive: true,
          departments: { some: { deletedAt: null, isActive: true } },
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          departments: {
            where: { deletedAt: null, isActive: true },
            orderBy: { name: "asc" },
            select: { id: true, name: true },
          },
        },
      }),
      prisma.academicLevel.findMany({
        orderBy: { rank: "asc" },
        select: { id: true, name: true, rank: true },
      }),
    ]);

    return { error: null, institutions, faculties, academicLevels };
  } catch (error) {
    console.error("Failed to load onboarding academic catalog", error);
    return {
      error: "We could not load the academic catalog. Please check the production database configuration.",
      institutions: [],
      faculties: [],
      academicLevels: [],
    };
  }
}

export default async function StudentOnboardingPage() {
  const [user, catalog] = await Promise.all([
    requireStudentUser(),
    getOnboardingCatalog(),
  ]);

  return (
    <StudentOnboardingClient
      catalog={catalog}
      initialFirstName={user.firstName ?? ""}
      initialLastName={user.lastName ?? ""}
    />
  );
}
