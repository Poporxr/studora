import { NextResponse } from "next/server";
import { UserStatus } from "@/app/generated/prisma/client";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { isUserApprovedVerified } from "@/lib/user-verifications";

function unavailableProfile(status: "DEACTIVATED" | "NOT_FOUND" | "SUSPENDED") {
  const copy = {
    DEACTIVATED: {
      message: "This profile is no longer active.",
      title: "Profile unavailable",
    },
    NOT_FOUND: {
      message: "The profile link may be old, private, or removed.",
      title: "Profile not found",
    },
    SUSPENDED: {
      message: "This account is suspended, so its public profile is hidden.",
      title: "Account suspended",
    },
  }[status];

  return NextResponse.json({
    id: null,
    message: copy.message,
    name: copy.title,
    profileStatus: status,
    title: copy.title,
    username: null,
  }, { status: 200 });
}

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const { userId } = await params;

    const [me, user] = await Promise.all([
      prisma.user.findFirst({ where: { clerkId: clerkId! }, select: { id: true } }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          deletedAt: true,
          id: true,
          firstName: true,
          lastName: true,
          username: true,
          status: true,
          imageUrl: true,
          studentProfile: {
            select: {
              bio: true,
              instagramHandle: true,
              xHandle: true,
              universityId: true,
              university: { select: { name: true, shortName: true } },
              department: { select: { name: true } },
              level: { select: { name: true } }
            }
          },
          userBadges: {
            select: {
              badge: { select: { name: true, kind: true, iconUrl: true } }
            }
          },
          _count: {
            select: {
              authoredResources: true,
              followers: true,
              following: true,
            }
          }
        }
      }),
    ]);

    if (!user) {
      return unavailableProfile("NOT_FOUND");
    }

    if (user.deletedAt) {
      return unavailableProfile("NOT_FOUND");
    }

    if (user.status === UserStatus.SUSPENDED) {
      return unavailableProfile("SUSPENDED");
    }

    if (user.status === UserStatus.DEACTIVATED) {
      return unavailableProfile("DEACTIVATED");
    }

    const [profileImageUrls, amIFollowing, isVerified, subscriptionBadgeUserIds] = await Promise.all([
      getLatestProfileImageUrls([user.id]),
      me && me.id !== user.id
        ? prisma.follow.findUnique({
            where: { followerId_followingId: { followerId: me.id, followingId: user.id } },
            select: { id: true },
          }).then(Boolean)
        : Promise.resolve(false),
      isUserApprovedVerified(user.id),
      getProSubscriptionBadgeUserIds([user.id]),
    ]);
    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    });

    return NextResponse.json({
      id: user.id,
      profileStatus: "ACTIVE",
      name: [user.firstName, user.lastName].filter(Boolean).join(" "),
      username: user.username,
      imageUrl: authorImageUrl,
      bio: user.studentProfile?.bio,
      instagramHandle: user.studentProfile?.instagramHandle,
      xHandle: user.studentProfile?.xHandle,
      universityId: user.studentProfile?.universityId,
      university: user.studentProfile?.university?.name,
      universityShortName: user.studentProfile?.university?.shortName,
      department: user.studentProfile?.department?.name,
      level: user.studentProfile?.level?.name,
      badges: user.userBadges.map(b => b.badge),
      amIFollowing,
      isVerified,
      subscriptionBadge: subscriptionBadgeUserIds.has(user.id),
      stats: {
        posts: user._count.authoredResources,
        followers: user._count.followers,
        following: user._count.following,
      }
    }, {
      // Viewer-dependent (amIFollowing) now, so this can no longer be a
      // shared/public cache entry — kept short-lived rather than dropped
      // entirely since the rest of the payload is still cheap to reuse
      // across the same viewer's rapid re-visits (e.g. tab-switching back
      // to a profile).
      headers: {
        "Cache-Control": "private, max-age=20",
      },
    });
  } catch (error: unknown) {
    console.error("[mobile-user-profile]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
