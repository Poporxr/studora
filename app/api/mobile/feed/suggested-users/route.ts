import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getApprovedVerificationUserIds } from "@/lib/user-verifications";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-suggested-users:${clerkId}`,
      limit: 10,
      message: "Too many requests. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await prisma.user.findFirst({
      where: { clerkId: clerkId! },
      select: { id: true, studentProfile: { select: { universityId: true, departmentId: true } } }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const universityId = user.studentProfile?.universityId;
    if (!universityId) {
      return NextResponse.json({ users: [] });
    }

    // Find suggested users: active students in the same university (prioritizing same department)
    // with most followers or posts.
    const suggestedUsers = await prisma.user.findMany({
      where: {
        id: { not: user.id }, // Exclude self
        status: "ACTIVE",
        studentProfile: {
          universityId,
        }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        imageUrl: true,
        clerkId: true,
        studentProfile: {
          select: {
            bio: true,
            university: { select: { name: true, shortName: true } },
            department: { select: { name: true } },
            level: { select: { name: true } }
          }
        },
        _count: {
          select: { authoredResources: true, followers: true, following: true }
        }
      },
      take: 20,
      orderBy: {
        followers: { _count: 'desc' }
      }
    });

    const suggestedUserIds = suggestedUsers.map(u => u.id);
    const [profileImageUrls, verifiedUserIds, subscriptionBadgeUserIds] = await Promise.all([
      getLatestProfileImageUrls(suggestedUserIds),
      getApprovedVerificationUserIds(suggestedUserIds),
      getProSubscriptionBadgeUserIds(suggestedUserIds),
    ]);

    const formattedUsers = suggestedUsers.map(u => ({
      id: u.id,
      name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
      username: u.username ? `@${u.username}` : null,
      imageUrl: getResolvedProfileImageUrl({
        fallbackUrl: u.imageUrl,
        latestImageUrls: profileImageUrls,
        userId: u.id,
      }),
      bio: u.studentProfile?.bio || null,
      university: u.studentProfile?.university.name || null,
      universityShortName: u.studentProfile?.university.shortName || null,
      department: u.studentProfile?.department?.name || null,
      level: u.studentProfile?.level?.name || null,
      badges: [], // Placeholder for badges
      isVerified: verifiedUserIds.has(u.id),
      subscriptionBadge: subscriptionBadgeUserIds.has(u.id),
      stats: {
        posts: u._count.authoredResources,
        followers: u._count.followers,
        following: u._count.following,
      }
    }));

    // Randomize slightly so they don't see the exact same list every time
    const shuffled = formattedUsers.sort(() => 0.5 - Math.random()).slice(0, 10);

    return NextResponse.json({ users: shuffled }, {
      headers: {
        "Cache-Control": "private, max-age=600", // Cache for 10 minutes for this user
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-feed-suggested-users]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
