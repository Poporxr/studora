import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { UserRole, UserStatus } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import {
  AuthSyncConflictError,
  syncClerkUser,
} from "@/lib/auth/sync-clerk-user";

const loginRedirect = "/login?reason=unauthorized";

async function findDbUser(clerkId: string) {
	return prisma.user.findUnique({
		where: { clerkId },
		include: {
			studentProfile: true,
		},
	});
}

export async function getCurrentDbUser() {
	const { userId } = await auth();

	if (!userId) {
		return null;
	}

	const existingUser = await findDbUser(userId);

	if (existingUser?.deletedAt) {
		return null;
	}

	if (existingUser) {
		return existingUser;
	}

	const clerkUser = await currentUser();

	if (!clerkUser) {
		return null;
	}

	await syncClerkUser(clerkUser);

	return findDbUser(userId);
}

export async function requireCurrentUser() {
<<<<<<< HEAD
	const user = await getCurrentDbUser();
=======
  let user: Awaited<ReturnType<typeof getCurrentDbUser>>;

  try {
    user = await getCurrentDbUser();
  } catch (error) {
    if (error instanceof AuthSyncConflictError) {
      redirect("/logout?reason=account-conflict");
    }

    throw error;
  }
>>>>>>> b29216ddc7d8597a674969749443f0c48f9429ad

	if (!user) {
		redirect(loginRedirect);
	}

	return user;
}

export async function requireAdminUser() {
	const user = await requireCurrentUser();

	if (user.role !== UserRole.ADMIN) {
		redirect(loginRedirect);
	}

	return user;
}

export async function requireStudentUser() {
	const user = await requireCurrentUser();

	if (user.role !== UserRole.STUDENT) {
		redirect("/admin/dashboard");
	}

<<<<<<< HEAD
	return user;
=======
  if (user.status === UserStatus.SUSPENDED) {
    redirect("/logout?reason=account-suspended");
  }

  if (user.status === UserStatus.DEACTIVATED) {
    redirect("/logout?reason=account-deactivated");
  }

  return user;
>>>>>>> b29216ddc7d8597a674969749443f0c48f9429ad
}

export function isStudentOnboardingComplete(
	user: Awaited<ReturnType<typeof requireStudentUser>>,
) {
<<<<<<< HEAD
	return user.onboardingDone && Boolean(user.studentProfile);
=======
  const profile = user.studentProfile;

  return Boolean(
    user.onboardingDone &&
      profile?.universityId &&
      profile.facultyId &&
      profile.departmentId &&
      profile.levelId &&
      profile.currentTermId,
  );
>>>>>>> b29216ddc7d8597a674969749443f0c48f9429ad
}
