import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ResourceStatus } from "@/app/generated/prisma/client";
import {
  isStudentOnboardingComplete,
  requireStudentUser,
} from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { isUserApprovedVerified } from "@/lib/user-verifications";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { StudentShellClient } from "./student-shell-client";

export default async function StudentLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await requireStudentUser();

  if (!isStudentOnboardingComplete(user)) {
    redirect("/student/onboarding");
  }

  const [profileImageUrls, profileContext, totalUploads, subscriberCount, subscriptionCount, verified, subscriptionBadgeUserIds] =
    await Promise.all([
      getLatestProfileImageUrls([user.id]),
      prisma.studentProfile.findUnique({
        where: { userId: user.id },
        select: {
          department: {
            select: {
              name: true,
            },
          },
          level: {
            select: {
              code: true,
              name: true,
            },
          },
          university: {
            select: {
              name: true,
              shortName: true,
            },
          },
        },
      }),
      prisma.resource.count({
        where: {
          authorId: user.id,
          deletedAt: null,
          status: ResourceStatus.APPROVED,
        },
      }),
      prisma.follow.count({
        where: {
          followingId: user.id,
        },
      }),
      prisma.follow.count({
        where: {
          followerId: user.id,
        },
      }),
      isUserApprovedVerified(user.id),
      getProSubscriptionBadgeUserIds([user.id]),
    ]);
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  const session = {
    id: user.id,
    name: displayName,
    email: user.email,
    imageUrl: getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    }),
    department: profileContext?.department?.name ?? "Department",
    level: profileContext?.level?.code ?? profileContext?.level?.name ?? "Level",
    role: "Student",
    subscriberCount,
    subscriptionCount,
    totalUploads,
    university:
      profileContext?.university?.shortName ??
      profileContext?.university?.name ??
      "University",
    username: user.username ? `@${user.username}` : `@${user.email.split("@")[0]}`,
    verified,
    subscriptionBadge: subscriptionBadgeUserIds.has(user.id),
  };

  return (
    <ConvexClientProvider>
      <StudentShellClient user={session}>{children}</StudentShellClient>
    </ConvexClientProvider>
  );
}
