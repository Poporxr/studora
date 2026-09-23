import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import prisma from "@/lib/prisma";
import { getStudentHomePageData } from "@/lib/student-home-feed";

import { StudentDashboardFeedClient } from "./student-dashboard-feed-client";

export const dynamic = "force-dynamic";

function getInitials(value: string) {
  return value
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default async function HomePage() {
  const { initialFeed, user } = await getStudentHomePageData();
  const [profileImageUrls, academicProfile, subscriptionBadgeUserIds] = await Promise.all([
    getLatestProfileImageUrls([user.id]),
    user.studentProfile
      ? getStudentAcademicLabels(user.id)
      : Promise.resolve(null),
    getProSubscriptionBadgeUserIds([user.id]),
  ]);
  const name =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.username ||
    user.email;

  return (
    <StudentDashboardFeedClient
      initialFeed={initialFeed}
      viewer={{
        subscriptionBadge: subscriptionBadgeUserIds.has(user.id),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        }),
        academic: {
          department: academicProfile?.department ?? "Department",
          level: academicProfile?.level ?? "Level",
          university: academicProfile?.university ?? "University",
        },
        initials: getInitials(name),
        userId: user.id,
      }}
    />
  );
}

async function getStudentAcademicLabels(userId: string) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      department: { select: { name: true } },
      level: { select: { code: true, name: true } },
      university: { select: { name: true, shortName: true } },
    },
  });

  return {
    department: profile?.department?.name ?? null,
    level: profile?.level?.code ?? profile?.level?.name ?? null,
    university: profile?.university?.shortName ?? profile?.university?.name ?? null,
  };
}
