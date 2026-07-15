import { NextResponse } from "next/server";
import { requireMobileAuth } from "@/lib/mobile-auth";
import prisma from "@/lib/prisma";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  try {
    const { errorResponse } = await requireMobileAuth(request);
    if (errorResponse) return errorResponse;

    const { userId } = await params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        imageUrl: true,
        studentProfile: {
          select: {
            bio: true,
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
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const profileImageUrls = await getLatestProfileImageUrls([user.id]);
    const authorImageUrl = getResolvedProfileImageUrl({
      fallbackUrl: user.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: user.id,
    });

    return NextResponse.json({
      id: user.id,
      name: [user.firstName, user.lastName].filter(Boolean).join(" "),
      username: user.username,
      imageUrl: authorImageUrl,
      bio: user.studentProfile?.bio,
      university: user.studentProfile?.university?.name,
      universityShortName: user.studentProfile?.university?.shortName,
      department: user.studentProfile?.department?.name,
      level: user.studentProfile?.level?.name,
      badges: user.userBadges.map(b => b.badge),
      stats: {
        posts: user._count.authoredResources,
        followers: user._count.followers,
        following: user._count.following,
      }
    }, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60",
      },
    });
  } catch (error: any) {
    console.error("[mobile-user-profile]", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
