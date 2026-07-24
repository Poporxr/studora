import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { cache } from "react";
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

export const getCurrentDbUser = cache(async function getCurrentDbUser() {
	const { userId } = await auth();

	if (!userId) {
		return null;
	}

	let existingUser = await findDbUser(userId);

	if (existingUser?.deletedAt) {
		return null;
	}

	if (existingUser) {
		const isProfileMissing =
			!existingUser.onboardingDone ||
			!existingUser.studentProfile?.universityId ||
			!existingUser.studentProfile?.departmentId;

		if (isProfileMissing) {
			const clerkUser = await currentUser();
			if (clerkUser) {
				const isClerkOnboarded =
					clerkUser.publicMetadata?.onboardingComplete === true ||
					clerkUser.unsafeMetadata?.onboardingComplete === true ||
					Boolean(clerkUser.publicMetadata?.academicProfile || clerkUser.unsafeMetadata?.academicProfile);

				if (isClerkOnboarded) {
					await syncClerkUser(clerkUser);
					existingUser = await findDbUser(userId);
				}
			}
		}

		return existingUser;
	}

	const clerkUser = await currentUser();

	if (!clerkUser) {
		return null;
	}

	await syncClerkUser(clerkUser);

	return findDbUser(userId);
});

export async function requireCurrentUser() {
	let user: Awaited<ReturnType<typeof getCurrentDbUser>>;

	try {
		user = await getCurrentDbUser();
	} catch (error) {
		if (error instanceof AuthSyncConflictError) {
			redirect("/logout?reason=account-conflict");
		}

		throw error;
	}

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

	if (user.status === UserStatus.SUSPENDED) {
		redirect("/logout?reason=account-suspended");
	}

	if (user.status === UserStatus.DEACTIVATED) {
		redirect("/logout?reason=account-deactivated");
	}

	return user;
}

export function isStudentOnboardingComplete(
	user: Awaited<ReturnType<typeof requireStudentUser>>,
) {
	const profile = user.studentProfile;

	// levelId and currentTermId are optional in the mobile-mirrored flow —
	// only require the fields that are always collected: universityId and
	// departmentId. onboardingDone is the authoritative server-side flag set
	// by the complete-onboarding endpoint via Clerk metadata + syncClerkUser.
	return Boolean(
		user.onboardingDone &&
			profile?.universityId &&
			profile.departmentId,
	);
}
