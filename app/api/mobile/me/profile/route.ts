import { NextResponse } from "next/server";
import { requireMobileActiveUser } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { checkApiRateLimit } from "@/lib/api-rate-limit";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import {
  StudentContentPolicyError,
  validateDisplayNamePart,
  validatePublicTextPolicy,
  validateUsernamePolicy,
} from "@/lib/student-content-policy";
import { validateSocialHandlePolicy } from "@/lib/handle-policy";

async function loadUser(clerkId: string) {
  return prisma.user.findFirst({
    where: { clerkId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      username: true,
      imageUrl: true,
      studentProfile: { select: { bio: true, instagramHandle: true, xHandle: true, publicProfile: true } },
    },
  });
}

export async function GET(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const user = await loadUser(clerkId!);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const [profileImageUrls, subscriptionBadgeUserIds] = await Promise.all([
      getLatestProfileImageUrls([user.id]),
      getProSubscriptionBadgeUserIds([user.id]),
    ]);
    const imageUrl = getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    });

    return NextResponse.json({
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      username: user.username ?? "",
      bio: user.studentProfile?.bio ?? "",
      instagramHandle: user.studentProfile?.instagramHandle ?? "",
      xHandle: user.studentProfile?.xHandle ?? "",
      publicProfile: user.studentProfile?.publicProfile ?? false,
      imageUrl,
      subscriptionBadge: subscriptionBadgeUserIds.has(user.id),
    });
  } catch (error) {
    console.error("[mobile-me-profile-get]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

type ProfilePatchPayload = {
  firstName?: string;
  lastName?: string;
  username?: string;
  bio?: string;
  instagramHandle?: string;
  xHandle?: string;
  publicProfile?: boolean;
};

export async function PATCH(request: Request) {
  try {
    const { userId: clerkId, errorResponse } = await requireMobileActiveUser(request);
    if (errorResponse) return errorResponse;

    const limited = await checkApiRateLimit({
      key: `studora:ratelimit:mobile-me-profile-patch:${clerkId}`,
      limit: 10,
      message: "Too many profile updates. Try again shortly.",
      windowSeconds: 60,
    });
    if (limited) return limited;

    const user = await loadUser(clerkId!);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = (await request.json().catch(() => null)) as ProfilePatchPayload | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const userData: { firstName?: string; lastName?: string; username?: string } = {};
    const profileData: {
      bio?: string;
      instagramHandle?: string | null;
      xHandle?: string | null;
      publicProfile?: boolean;
    } = {};

    if (typeof body.firstName === "string") {
      const result = validateDisplayNamePart(body.firstName, "First name");
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
      userData.firstName = result.value;
    }

    if (typeof body.lastName === "string") {
      const result = validateDisplayNamePart(body.lastName, "Last name");
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
      userData.lastName = result.value;
    }

    if (typeof body.username === "string") {
      const trimmed = body.username.trim();
      if (!trimmed) {
        return NextResponse.json({ error: "Username is required." }, { status: 400 });
      }
      const result = validateUsernamePolicy(trimmed);
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });

      const existing = await prisma.user.findFirst({
        where: { username: { equals: result.value, mode: "insensitive" }, NOT: { id: user.id } },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
      }
      userData.username = result.value;
    }

    if (typeof body.bio === "string") {
      const result = validatePublicTextPolicy(body.bio, "Bio");
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
      profileData.bio = result.value;
    }

    if (typeof body.instagramHandle === "string") {
      const result = validateSocialHandlePolicy(body.instagramHandle, "Instagram");
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
      // null (not undefined) — an empty submission means "clear the handle,"
      // and Prisma treats `undefined` as "don't touch this field at all."
      profileData.instagramHandle = result.value || null;
    }

    if (typeof body.xHandle === "string") {
      const result = validateSocialHandlePolicy(body.xHandle, "X");
      if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 });
      profileData.xHandle = result.value || null;
    }

    if (typeof body.publicProfile === "boolean") {
      profileData.publicProfile = body.publicProfile;
    }

    await prisma.$transaction([
      ...(Object.keys(userData).length > 0
        ? [prisma.user.update({ where: { id: user.id }, data: userData })]
        : []),
      ...(Object.keys(profileData).length > 0
        ? [
            prisma.studentProfile.update({
              where: { userId: user.id },
              data: profileData,
            }),
          ]
        : []),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof StudentContentPolicyError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[mobile-me-profile-patch]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
