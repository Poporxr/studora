import { StudentAvatar } from "../../_components/student-avatar";
import { LocalLikeButton } from "../../_components/local-like-button";
import { ProfileShareButton } from "../../_components/profile-share-button";
import { StudentProfileHeader } from "../../_components/student-profile-header";
import { getProSubscriptionBadgeUserIds } from "@/lib/mobile-subscription-badge";
import { getVisibleProfileBadges } from "@/lib/student-profile-badges";
import { ProfileFeedCard } from "../../_components/profile-feed-card";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Check, Download, FileText, MessageCircle, Paperclip, Settings, Star, UserPlus, UsersRound } from "lucide-react";

import { PostKind, ResourceStatus, ResourceVisibility } from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import { getLatestProfileImageUrls, getResolvedProfileImageUrl } from "@/lib/profile-images";
import { isUserApprovedVerified } from "@/lib/user-verifications";
import { api } from "@/convex/_generated/api";




import { ProfileCommentsButton, ProfilePostPanelController } from "../../_components/profile-post-panel-controller";




import { ProfileTwoColumnLayout } from "../../profile/ProfileLayout";

import { StudentBackButton } from "../../_components/student-back-button";
import { PublicProfileScrollChrome } from "./public-profile-scroll-chrome";

export const dynamic = "force-dynamic";

const visibleResourceWhere = {
  deletedAt: null,
  status: ResourceStatus.APPROVED,
  visibility: {
    in: [
      ResourceVisibility.PUBLIC,
      ResourceVisibility.STUDENTS_ONLY,
      ResourceVisibility.COURSE_ONLY,
    ],
  },
};

const tabs = ["Posts", "Uploads", "Comments"] as const;

type ProfileTab = (typeof tabs)[number];

export type StudentPublicProfileResource = {
  id: string;
  subscriptionBadge?: boolean;
  authorId: string | null;
  author: string;
  authorHandle: string;
  authorImageUrl: string | null;
  authorInitials: string;
  title: string;
  description: string;
  href: string;
  previewHref: string;
  previewTitle: string;
  previewBody: string;
  fileType: string;
  fileSize: string;
  pages: string;
  courseCode: string;
  level: string;
  views: string;
  likes: string;
  comments: string;
  reposts: string;
  uploadedAt: string;
  badge: string;
  kind: PostKind;
  mediaUrl: string | null;
  fileUrl: string | null;
  thumbnailUrl: string | null;
  previewPages: { imageUrl: string; width: number; height: number; pageNumber: number; blurhash?: string | null }[];
  viewerLiked: boolean;
  viewerBookmarked: boolean;
  pollOptions: { id: string; text: string; voteCount: number }[];
  quizOptions: { answerCount: number; id: string; text: string }[];
  viewerPollVoteOptionId: string | null;
  viewerQuizAnswer: { correctOptionId: string | null; isCorrect: boolean; optionId: string } | null;
};

type StudentPublicProfileComment = {
  resourceId: string;
  viewerLiked: boolean;
  id: string;
  body: string;
  likes: string;
  postedAt: string;
  replyCount: number;
  resourceHref: string;
  resourceMeta: string;
  resourceTitle: string;
};

export type StudentPublicProfileData = {
  isPerson: boolean;
  subscriptionBadge: boolean;
  hasMore: boolean;
  id: string;
  name: string;
  handle: string;
  imageUrl: string | null;
  initials: string;
  university: string;
  universityId?: string;
  program: string;
  level: string;
  bio: string;
  isVerified: boolean;
  stats: {
    posts: string;
    uploads: string;
    downloads: string;
    saved: string;
  };
  social: {
    amISubscribed: boolean;
    subscribers: number;
    subscriptions: number;
  };
  badges: string[];
  resources: StudentPublicProfileResource[];
  comments: StudentPublicProfileComment[];
  suggestedPeople: {
    id: string;
    href: string;
    name: string;
    handle: string;
    initials: string;
    program: string;
    tone: "emerald" | "blue" | "rose" | "violet" | "amber";
  }[];
};

type ConvexProfileCommentRecord = {
  _id: string;
  authorUserId: string;
  body: string;
  createdAt: number;
  parentCommentId?: string;
  resourceId: string;
  status?: string;
};

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    notation: value >= 1000 ? "compact" : "standard",
  }).format(value);
}

function formatFileSize(sizeBytes: number | null | undefined) {
  if (!sizeBytes || sizeBytes <= 0) return "File";

  const units = ["B", "KB", "MB", "GB"];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: size >= 10 || unitIndex === 0 ? 0 : 1,
  }).format(size)} ${units[unitIndex]}`;
}

function formatPages(pageCount: number | null | undefined) {
  if (!pageCount || pageCount <= 0) return "PDF";
  return `${pageCount} page${pageCount === 1 ? "" : "s"}`;
}

function formatRelativeTime(date: Date | null | undefined) {
  if (!date) return "Now";

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60_000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

function formatResourceType(type: string) {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getInitials(value: string) {
  const parts = value
    .replace(/department|dept\./gi, "")
    .split(/[\s_-]+/)
    .filter(Boolean);

  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();

  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getHandle(value: string) {
  const handle = value
    .toLowerCase()
    .replace(/department|dept\./g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);

  return `@${handle || "studora"}`;
}

function getConvexClient() {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? process.env.CONVEX_URL;
  return convexUrl ? new ConvexHttpClient(convexUrl) : null;
}

function getFileType(fileName: string | undefined, mimeType: string | null | undefined) {
  if (mimeType?.includes("pdf")) return "PDF";
  return fileName?.split(".").pop()?.toUpperCase() || "FILE";
}

type ProfileResourceRecord = Awaited<
  ReturnType<typeof getProfileResources>
>[number];

function mapResource(
  resource: ProfileResourceRecord,
  profileImageUrls: Map<string, string>,
): StudentPublicProfileResource {
  const file = resource.files[0];
  const courseCode = resource.course?.code ?? (resource.type ? formatResourceType(resource.type) : "Post");
  const description =
    resource.description ??
    `A ${resource.type ? formatResourceType(resource.type).toLowerCase() : "post"} resource for ${courseCode}.`;
  const author =
    [resource.author?.firstName, resource.author?.lastName]
      .filter(Boolean)
      .join(" ") ||
    resource.author?.username ||
    resource.author?.email ||
    resource.sourceName ||
    "Studora Library";

  return {
    id: resource.id,
    authorId: resource.author?.id ?? null,
    author,
    authorHandle: resource.author?.username
      ? `@${resource.author.username}`
      : getHandle(author),
    authorImageUrl: getResolvedProfileImageUrl({
      fallbackUrl: resource.author?.imageUrl,
      latestImageUrls: profileImageUrls,
      userId: resource.author?.id,
    }),
    authorInitials: getInitials(author),
    title: resource.title,
    description,
    href: `/student/post/${resource.id}`,
    previewHref: resource.kind === PostKind.RESOURCE ? `/student/home?document=${resource.id}` : `/student/post/${resource.id}`,
    previewTitle: file?.label || file?.fileName || resource.title,
    previewBody:
      resource.description ??
      "Open this resource to preview its files, save it, or download it for study.",
    fileType: getFileType(file?.fileName, file?.mimeType),
    fileSize: formatFileSize(file?.sizeBytes),
    pages: formatPages(file?.pageCount),
    courseCode,
    level:
      resource.course?.level?.code ??
      resource.course?.level?.name ??
      "General",
    views: formatCompactNumber(resource.viewCount || resource._count.views),
    likes: formatCompactNumber(resource.reactionCount),
    comments: formatCompactNumber(resource.commentCount),
    reposts: formatCompactNumber(resource.repostCount),
    uploadedAt: formatRelativeTime(resource.publishedAt ?? resource.createdAt),
    badge: resource.type ? formatResourceType(resource.type) : "Post",
    kind: resource.kind,
    mediaUrl: resource.thumbnailUrl ?? file?.url ?? null,
    fileUrl: file?.url ?? null,
    thumbnailUrl: resource.thumbnailUrl,
    previewPages: file?.uploadedDocument?.previewPages ?? [],
    viewerLiked: false,
    viewerBookmarked: resource.postBookmarks.length > 0,
    pollOptions: resource.pollOptions.map((option) => ({
      id: option.id,
      text: option.text,
      voteCount: option.voteCount,
    })),
    quizOptions: resource.quizOptions.map((option) => ({
      answerCount: option.answerCount,
      id: option.id,
      text: option.text,
    })),
    viewerPollVoteOptionId: resource.pollVotes[0]?.optionId ?? null,
    viewerQuizAnswer: resource.quizAnswers[0]
      ? {
          correctOptionId: resource.quizOptions.find((option) => option.isCorrect)?.id ?? null,
          isCorrect: resource.quizAnswers[0].isCorrect,
          optionId: resource.quizAnswers[0].optionId,
        }
      : null,
  };
}

async function getProfileResources(where: {
  authorId?: string;
  departmentId?: string;
}, viewerId?: string, tab: ProfileTab = "Uploads", page = 1) {
  return prisma.resource.findMany({
    where: {
      ...visibleResourceWhere,
      kind: tab === "Posts" ? { not: PostKind.RESOURCE } : PostKind.RESOURCE,
      ...(where.authorId ? { authorId: where.authorId } : {}),
      ...(where.departmentId
        ? { course: { departmentId: where.departmentId } }
        : {}),
    },
    include: {
      course: {
        select: {
          code: true,
          title: true,
          level: {
            select: {
              code: true,
              name: true,
            },
          },
        },
      },
      author: {
        select: {
          email: true,
          firstName: true,
          id: true,
          imageUrl: true,
          lastName: true,
          username: true,
        },
      },
      files: {
        orderBy: { sortOrder: "asc" },
        select: {
          fileName: true,
          label: true,
          mimeType: true,
          pageCount: true,
          sizeBytes: true,
          url: true,
          uploadedDocument: { select: { previewPages: {
            orderBy: { pageNumber: "asc" },
            select: { imageUrl: true, width: true, height: true, pageNumber: true, blurhash: true },
            take: 10,
          } } },
        },
        take: 1,
      },
      postBookmarks: { where: { userId: viewerId ?? "" }, select: { id: true }, take: 1 },
      pollOptions: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, text: true, voteCount: true },
      },
      pollVotes: viewerId
        ? { where: { userId: viewerId }, select: { optionId: true }, take: 1 }
        : false,
      quizOptions: {
        orderBy: { sortOrder: "asc" },
        select: { answerCount: true, id: true, isCorrect: true, text: true },
      },
      quizAnswers: viewerId
        ? { where: { userId: viewerId }, select: { isCorrect: true, optionId: true }, take: 1 }
        : false,
      _count: {
        select: {
          bookmarks: true,
          downloads: true,
          views: true,
        },
      },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * 20,
    take: 21,
  });
}

async function mapProfileResources(
  resources: ProfileResourceRecord[],
  viewerId?: string,
) {
  const authorIds = resources
    .map((resource) => resource.author?.id)
    .filter(Boolean) as string[];
  const [profileImageUrls, subscriptionBadgeUserIds] = await Promise.all([getLatestProfileImageUrls(authorIds), getProSubscriptionBadgeUserIds(authorIds)]);
  const mappedResources = resources.slice(0, 20).map((resource) =>
    ({ ...mapResource(resource, profileImageUrls), subscriptionBadge: Boolean(resource.author?.id && subscriptionBadgeUserIds.has(resource.author.id)) }),
  );

  const convex = getConvexClient();
  if (convex && viewerId && mappedResources.length) {
    try {
      const likedIds = new Set(await convex.query(api.resourceReactions.getViewerLikedMany, {
        resourceIds: mappedResources.map((resource) => resource.id), userId: viewerId,
      }));
      for (const resource of mappedResources) resource.viewerLiked = likedIds.has(resource.id);
    } catch {
      // Reactions can still be updated when the live service is unavailable.
    }
  }
  return mappedResources;
}

async function getStats(where: { authorId?: string; course?: { departmentId: string } }) {
  const groups = await prisma.resource.groupBy({
    by: ["kind"], where: { ...visibleResourceWhere, ...where },
    _count: { _all: true }, _sum: { downloadCount: true, bookmarkCount: true },
  });
  let posts = 0, uploads = 0, downloads = 0, saved = 0;
  for (const group of groups) {
    if (group.kind === PostKind.RESOURCE) {
      uploads += group._count._all;
      downloads += group._sum.downloadCount ?? 0;
      saved += group._sum.bookmarkCount ?? 0;
    } else posts += group._count._all;
  }
  return { posts: formatCompactNumber(posts), uploads: formatCompactNumber(uploads), downloads: formatCompactNumber(downloads), saved: formatCompactNumber(saved), uploadCount: uploads };
}

async function getProfileComments(authorUserId: string, viewerUserId?: string): Promise<StudentPublicProfileComment[]> {
  const convex = getConvexClient();

  if (!convex) {
    return [];
  }

  try {
    const comments = (await convex.query(api.comments.listByAuthor, {
      authorUserId,
      limit: 60,
    })) as ConvexProfileCommentRecord[];

    const visibleComments = comments.filter(
      (comment) => !comment.status || comment.status === "visible",
    );

    if (visibleComments.length === 0) {
      return [];
    }

    const resources = await prisma.resource.findMany({
      where: {
        ...visibleResourceWhere,
        id: {
          in: [...new Set(visibleComments.map((comment) => comment.resourceId))],
        },
      },
      include: {
        course: {
          select: {
            code: true,
            level: {
              select: {
                code: true,
                name: true,
              },
            },
            title: true,
          },
        },
      },
    });

    const resourcesById = new Map(resources.map((resource) => [resource.id, resource]));
    const reactions = viewerUserId ? await convex.query(api.commentReactions.getSummaryMany, {
      commentIds: visibleComments.map(comment => comment._id as import("@/convex/_generated/dataModel").Id<"comments">), userId: viewerUserId,
    }) : {};

    return visibleComments
      .map((comment) => {
        const resource = resourcesById.get(comment.resourceId);

        if (!resource) {
          return null;
        }

        return {
          id: comment._id,
          body: comment.body,
          likes: formatCompactNumber(reactions[comment._id]?.count ?? 0),
          viewerLiked: reactions[comment._id]?.viewerLiked ?? false,
          resourceId: resource.id,
          postedAt: formatRelativeTime(new Date(comment.createdAt)),
          replyCount: 0,
          resourceHref: `/student/post/${resource.id}`,
          resourceMeta:
            resource.course?.code ??
            resource.course?.title ??
            (resource.type ? formatResourceType(resource.type) : "Post"),
          resourceTitle: resource.title,
        };
      })
      .filter((comment): comment is StudentPublicProfileComment => Boolean(comment))
      .slice(0, 24);
  } catch (error) {
    console.error("Failed to load profile comments", authorUserId, error);
    return [];
  }
}

async function getSuggestedPeople(args: {
  excludeUserId?: string;
  departmentId?: string;
  universityId?: string;
}) {
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      status: "ACTIVE",
      ...(args.excludeUserId ? { id: { not: args.excludeUserId } } : {}),
      studentProfile: {
        is: {
          ...(args.departmentId ? { departmentId: args.departmentId } : {}),
          ...(args.universityId ? { universityId: args.universityId } : {}),
        },
      },
    },
    select: {
      email: true,
      firstName: true,
      id: true,
      lastName: true,
      username: true,
      studentProfile: {
        select: {
          department: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    take: 3,
  });

  const tones = ["emerald", "blue", "rose"] as const;

  return users.map((user, index) => {
    const name =
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      user.username ||
      user.email;

    return {
      id: user.id,
      href: `/student/user-profile/${user.id}`,
      name,
      handle: user.username ? `@${user.username}` : getHandle(name),
      initials: getInitials(name),
      program: user.studentProfile?.department?.name ?? "Student contributor",
      tone: tones[index % tones.length],
    };
  });
}

async function getPublicProfile(
  profileId: string,
  {
    includeComments = true,
    tab = "Posts",
    page = 1,
    viewerId,
  }: {
    includeComments?: boolean;
    tab?: ProfileTab;
    page?: number;
    viewerId?: string;
  } = {},
): Promise<StudentPublicProfileData | null> {
  const decodedProfileId = decodeURIComponent(profileId);

  if (decodedProfileId.startsWith("dept-")) {
    const departmentCode = decodedProfileId.slice(5);
    const department = await prisma.department.findFirst({
      where: {
        code: departmentCode.toUpperCase(),
        deletedAt: null,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    if (department) {
      const [resources, suggestedPeople] = await Promise.all([
        getProfileResources({ departmentId: department.id }, viewerId, tab, page),
        getSuggestedPeople({
          departmentId: department.id,
        }),
      ]);
      const topLevel =
        resources.find((resource) => resource.course?.level)?.course?.level?.code ??
        resources.find((resource) => resource.course?.level)?.course?.level?.name ??
        "All levels";

      return {
        id: department.id,
        isPerson: false,
        subscriptionBadge: false,
        hasMore: resources.length > 20,
        name: `${department.name} Dept.`,
        handle: `@${department.code.toLowerCase()}`,
        imageUrl: null,
        initials: getInitials(department.code),
        university: "Multiple Universities",
        program: department.name,
        level: topLevel,
        bio: `${department.name} resources and uploads shared across levels.`,
        isVerified: false,
        stats: await getStats({ course: { departmentId: department.id } }),
        social: { amISubscribed: false, subscribers: 0, subscriptions: 0 },
        badges: [],
        resources: await mapProfileResources(resources, viewerId),
        comments: [],
        suggestedPeople,
      };
    }
  }

  if (isUuid(decodedProfileId)) {
    const user = await prisma.user.findFirst({
      where: {
        id: decodedProfileId,
        deletedAt: null,
      },
      select: {
        email: true,
        firstName: true,
        id: true,
        imageUrl: true,
        lastName: true,
        username: true,
        userBadges: { select: { badge: { select: { name: true, kind: true, isActive: true } } } },
        _count: { select: { followers: { where: { follower: { deletedAt: null, status: "ACTIVE" } } }, following: { where: { following: { deletedAt: null, status: "ACTIVE" } } } } },
        followers: viewerId
          ? { where: { followerId: viewerId }, select: { id: true }, take: 1 }
          : false,
        studentProfile: {
          select: {
            bio: true,
            universityId: true,
            university: {
              select: {
                name: true,
                shortName: true,
              },
            },
            department: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
            level: {
              select: {
                code: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (user) {
      const [resources, comments, suggestedPeople] = await Promise.all([
        getProfileResources({ authorId: user.id }, viewerId, tab, page),
        includeComments ? getProfileComments(user.id, viewerId) : Promise.resolve([]),
        getSuggestedPeople({
          excludeUserId: user.id,
          departmentId: user.studentProfile?.department?.id,
          universityId: user.studentProfile?.universityId,
        }),
      ]);
      const name =
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.username ||
        user.email;
      const department = user.studentProfile?.department;
      const university = user.studentProfile?.university;
      const [isVerified, profileImageUrls, subscriptionBadgeUserIds, stats] = await Promise.all([
        isUserApprovedVerified(user.id),
        getLatestProfileImageUrls([user.id]),
        getProSubscriptionBadgeUserIds([user.id]),
        getStats({ authorId: user.id }),
      ]);

      return {
        id: user.id,
        isPerson: true,
        subscriptionBadge: subscriptionBadgeUserIds.has(user.id),
        hasMore: resources.length > 20,
        name,
        handle: user.username ? `@${user.username}` : getHandle(name),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        }),
        initials: getInitials(name),
        universityId: user.studentProfile?.universityId,
        university:
          university?.shortName ??
          university?.name ??
          "University",
        program: department?.name ?? "Shared Resources",
        level:
          user.studentProfile?.level?.name ??
          user.studentProfile?.level?.code ??
          "All levels",
        bio:
          user.studentProfile?.bio ??
          "",
        isVerified,
        stats,
        social: {
          amISubscribed: user.id === viewerId ? false : user.followers.length > 0,
          subscribers: user._count.followers,
          subscriptions: user._count.following,
        },
        badges: getVisibleProfileBadges(user.userBadges.map(item => item.badge), stats.uploadCount),
        resources: await mapProfileResources(resources, viewerId),
        comments,
        suggestedPeople,
      };
    }
  }

  return null;
}

// ── RIGHT RAIL ────────────────────────────────────────────────────────────────

const avatarTones: Record<string, string> = {
  emerald: "bg-emerald-600 text-white",
  blue: "bg-blue-600 text-white",
  rose: "bg-rose-500 text-white",
  violet: "bg-violet-600 text-white",
  amber: "bg-amber-500 text-white",
};

const quickActions: { icon: LucideIcon; label: string; href: string; description: string }[] = [
  { icon: FileText, label: "Home feed", href: "/student/home", description: "Share notes or past questions" },
  { icon: Download, label: "My downloads", href: "/student/downloads", description: "Files you've saved locally" },
  { icon: Paperclip, label: "Clipped", href: "/student/clipped", description: "Resources you've clipped" },
];

function ProfileRightRail({
  profile,
  isOwnProfile,
}: {
  profile: StudentPublicProfileData;
  isOwnProfile: boolean;
}) {
  return (
    <div className="px-4 py-5">
      <div className="space-y-3">

        {/* Activity snapshot */}
        <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
          <p className="mb-3 text-[13px] font-extrabold text-[var(--student-text)]">
            Activity snapshot
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[10px] bg-[var(--student-surface-alt)] px-3 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--student-accent-soft)]">
                <UserPlus className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.2} />
              </span>
              <span className="mt-3 block text-[18px] font-extrabold tabular-nums text-[var(--student-text)]">
                {formatCompactNumber(profile.social.subscribers)}
              </span>
              <span className="text-[11px] font-bold text-[var(--student-text-muted)]">
                followers
              </span>
            </div>
            <div className="rounded-[10px] bg-[var(--student-surface-alt)] px-3 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--student-accent-soft)]">
                <UsersRound className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.2} />
              </span>
              <span className="mt-3 block text-[18px] font-extrabold tabular-nums text-[var(--student-text)]">
                {formatCompactNumber(profile.social.subscriptions)}
              </span>
              <span className="text-[11px] font-bold text-[var(--student-text-muted)]">
                following
              </span>
            </div>
          </div>
        </section>

        {profile.badges.length ? <section className="rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4"><h2 className="mb-3 text-sm font-bold text-[var(--student-text)]">Achievements</h2>{profile.badges.map(badge => <p key={badge} className="flex items-center gap-2 py-1 text-xs text-[var(--student-text-muted)]"><Star size={14} />{badge}</p>)}</section> : null}

        {/* Quick actions — only for own profile */}
        {isOwnProfile ? (
          <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
            <p className="mb-3 text-[13px] font-extrabold text-[var(--student-text)]">
              Quick actions
            </p>
            <div className="space-y-1">
              {quickActions.map(({ icon: Icon, label, href, description }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 rounded-[10px] px-2 py-2.5 transition hover:bg-[var(--student-surface-alt)]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)]">
                    <Icon className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-[var(--student-text)]">
                      {label}
                    </p>
                    <p className="truncate text-[11px] text-[var(--student-text-muted)]">
                      {description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* People you may know / Similar contributors */}
        <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <p className="text-[13px] font-extrabold text-[var(--student-text)]">
              {isOwnProfile ? "People you may know" : "Similar contributors"}
            </p>
          </div>
          {profile.suggestedPeople.length > 0 ? (
            <div className="space-y-3">
              {profile.suggestedPeople.map((person) => (
                <Link key={person.id} href={person.href} className="flex items-center gap-2.5 rounded-[10px] transition hover:bg-[var(--student-surface-alt)]">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-black ring-1 ring-[var(--student-border)] ${avatarTones[person.tone]}`}
                  >
                    {person.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold text-[var(--student-text)]">
                      {person.name}
                    </p>
                    <p className="truncate text-[10.5px] text-[var(--student-text-muted)]">
                      {person.program}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--student-accent)] px-3 py-1 text-[11px] font-bold text-[var(--student-accent)]">
                    View
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-[var(--student-surface-alt)] px-3 py-3 text-[12px] leading-5 text-[var(--student-text-muted)]">
              Similar contributors will appear as more student profiles and uploads become available.
            </p>
          )}
          <Link
            href="/student/search"
            className="mt-3 inline-flex text-[11.5px] font-semibold text-[var(--student-accent)] transition hover:opacity-80"
          >
            See more
          </Link>
        </section>

        {/* Profile completeness — own profile only */}
        {false ? (
          <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[13px] font-extrabold text-[var(--student-text)]">
                Profile strength
              </p>
              <span className="text-[12px] font-bold text-[var(--student-accent)]">72%</span>
            </div>
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--student-surface-alt)]">
              <div
                className="h-full rounded-full bg-[var(--student-accent)] transition-all duration-700"
                style={{ width: "72%" }}
              />
            </div>
            <div className="space-y-1.5">
              {[
                { label: "Add a profile photo", done: false },
                { label: "Write a bio", done: true },
                { label: "Upload your first resource", done: true },
                { label: "Follow 3 people", done: false },
              ].map(({ label, done }) => (
                <div key={label} className="flex items-center gap-2">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-black ${
                      done
                        ? "bg-[var(--student-accent)] text-white"
                        : "border border-[var(--student-border)]"
                    }`}
                  >
                    {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                  </span>
                  <span
                    className={`text-[11.5px] font-medium ${
                      done
                        ? "text-[var(--student-text-soft)] line-through"
                        : "text-[var(--student-text-muted)]"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

      </div>
    </div>
  );
}

function ProfileCommentCard({
  profile,
  comment,
}: {
  profile: StudentPublicProfileData;
  comment: StudentPublicProfileComment;
}) {
  return (
    <article className="grid grid-cols-[36px_minmax(0,1fr)] gap-3 border-b border-[var(--student-border)] px-4 py-4 transition-colors hover:bg-[var(--student-surface-alt)] sm:px-6">
      <StudentAvatar name={profile.name} imageUrl={profile.imageUrl} initials={profile.initials} subscriptionBadge={profile.subscriptionBadge} size={36} />

      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href={`/student/user-profile/${profile.id}`}
            className="truncate text-[13px] font-bold text-[var(--student-text)] transition hover:text-[var(--student-accent)]"
          >
            {profile.name}
          </Link>
          <span className="text-[12px] text-[var(--student-text-muted)]">{profile.handle}</span>
          <span className="text-[12px] text-[var(--student-text-soft)]">.</span>
          <span className="text-[12px] text-[var(--student-text-muted)]">{comment.postedAt}</span>
        </div>

        <p className="mt-1.5 text-[13px] leading-6 text-[var(--student-text)]">
          {comment.body}
        </p>

        <div className="mt-2 flex items-center gap-6">
          <ProfileCommentsButton postId={comment.resourceId} count={comment.replyCount} />
          <LocalLikeButton ariaLabel="Like comment" icon="heart" live={false} resourceId={comment.resourceId} commentId={comment.id} initialLiked={comment.viewerLiked} initialLabel={comment.likes} className="ml-auto inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-full text-xs text-[var(--student-text-muted)]" />
        </div>

        <Link
          href={comment.resourceHref}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--student-surface-alt)] px-3 py-1.5 text-[11px] font-semibold text-[var(--student-text-muted)] transition hover:text-[var(--student-text)]"
        >
          <MessageCircle className="h-3.5 w-3.5 text-[var(--student-accent)]" strokeWidth={2.2} />
          <span className="truncate max-w-full">
            {comment.resourceMeta} . {comment.resourceTitle}
          </span>
        </Link>
      </div>
    </article>
  );
}

function EmptyTab({ tab }: { tab: ProfileTab }) {
  return (
    <div className="px-6 py-16 text-center">
      <p className="text-[14px] font-bold text-slate-900 dark:text-white">
        No {tab.toLowerCase()} yet
      </p>
      <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
        Activity will appear here as this profile grows.
      </p>
    </div>
  );
}

// ── MAIN VIEW ─────────────────────────────────────────────────────────────────

export async function StudentPublicProfileView({
  profileId,
  searchParams,
  isOwnProfile = false,
  viewer: providedViewer,
}: {
  profileId: string;
  searchParams: Promise<{ tab?: string | string[]; page?: string }>;
  isOwnProfile?: boolean;
  viewer?: Awaited<ReturnType<typeof requireStudentUser>>;
}) {
  const query = await searchParams;
  const selectedTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const activeTab = tabs.find((tab) => tab.toLowerCase() === selectedTab) ?? "Posts";
  const page = Math.max(1, Math.min(500, Math.floor(Number(query.page) || 1)));
  const viewer = providedViewer ?? (await requireStudentUser());
  const profile = await getPublicProfile(profileId, {
    includeComments: activeTab === "Comments",
    tab: activeTab,
    page,
    viewerId: viewer.id,
  });
  if (!profile) {
    notFound();
  }
  const visibleResources = activeTab !== "Comments" ? profile.resources : [];
  const visibleComments = activeTab === "Comments" ? profile.comments : [];
  const viewerName =
    [viewer.firstName, viewer.lastName].filter(Boolean).join(" ") ||
    viewer.username ||
    viewer.email;
  const viewerInitials = getInitials(viewerName);
  const viewingOwnProfile = isOwnProfile || profile.id === viewer.id;

  return (
    <div className="min-h-[100dvh] bg-[var(--student-app-bg)] md:h-full md:min-h-0 md:overflow-hidden">
      <PublicProfileScrollChrome />

      <div
        id="student-public-profile-root"
        className="min-h-[100dvh] bg-[var(--student-app-bg)] md:flex md:h-full md:min-h-0 md:flex-col md:overflow-hidden"
      >
        {/* Topbar */}
        <header
          id="student-public-profile-topbar"
          className="sticky top-0 z-40 translate-y-0 border-b border-[var(--student-border)] bg-[var(--student-shell)] backdrop-blur-xl transition-transform duration-300 ease-out"
        >
          <div className="mx-auto flex h-[56px] w-full max-w-[1180px] items-center gap-2 px-3 sm:px-4 xl:max-w-[1280px]">
            {<StudentBackButton
                label="Go back"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold leading-tight text-[var(--student-text)]">
                {profile.name}
              </p>
              <p className="truncate text-[12px] leading-tight text-[var(--student-text-muted)]">
                {formatCompactNumber(profile.social.subscribers)} followers
              </p>
            </div>
            {viewingOwnProfile ? (
              <Link
                href="/student/settings"
                aria-label="Open settings"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              >
                <Settings className="h-5 w-5" strokeWidth={2} />
              </Link>
            ) : (
              profile.isPerson ? <ProfileShareButton name={profile.name} userId={profile.id} /> : <span className="w-9" />
            )}
          </div>
        </header>

        {/*
         * TWO-COLUMN LAYOUT
         * Left  : profile hero + tabs + feed (scrolls with main)
         * Right : rail (independent scroll, lg+ only)
         */}
        <div className="mx-auto h-full min-h-0 w-full max-w-[1180px] xl:max-w-[1280px]">
          <ProfileTwoColumnLayout
            left={
              <ProfilePostPanelController>

            <StudentProfileHeader profile={profile} own={viewingOwnProfile} />

            {/* Tab nav */}
            <nav
              id="student-public-profile-tabs"
              className="sticky top-[56px] z-30 grid grid-cols-3 border-b border-[var(--student-border)] bg-[var(--student-shell)] backdrop-blur-xl transition-[top] duration-300 ease-out md:top-0"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab;
                return (
                  <Link
                    key={tab}
                    href={`?tab=${tab.toLowerCase()}`}
                    scroll={false}
                    aria-current={active ? "page" : undefined}
                    className={`relative py-3.5 text-center text-[14px] font-semibold transition ${
                      active
                        ? "text-[var(--student-text)]"
                        : "text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                    }`}
                  >
                    {tab === "Comments" ? "Discussions" : tab}
                    {tab !== "Comments" ? <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--student-surface-alt)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--student-text-muted)]">{tab === "Posts" ? profile.stats.posts : profile.stats.uploads}</span> : null}
                    {active ? (
                      <span className="absolute inset-x-8 bottom-0 h-[2px] rounded-t-full bg-[var(--student-accent)]" />
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            {/* Feed */}
            <div className="mx-auto w-full max-w-[760px] pb-[env(safe-area-inset-bottom)] md:pb-8">
              {activeTab !== "Comments"
                ? visibleResources.map((resource) => (
                    <ProfileFeedCard
                      key={resource.id}
                      profile={{ name: profile.name, handle: profile.handle, initials: profile.initials,
                        isVerified: profile.isVerified, university: profile.university, universityId: profile.universityId, program: profile.program, level: profile.level }}
                      resource={resource}
                      viewerImageUrl={viewer.imageUrl}
                      viewerInitials={viewerInitials}
                      viewerUserId={viewer.id}
                    />
                  ))
                : null}
              {activeTab === "Comments"
                ? visibleComments.map((comment) => (
                    <ProfileCommentCard
                      key={comment.id}
                      profile={profile}
                      comment={comment}
                    />
                  ))
                : null}
              {activeTab !== "Comments" && visibleResources.length === 0 ? (
                <EmptyTab tab={activeTab} />
              ) : null}
              {activeTab === "Comments" && visibleComments.length === 0 ? (
                <EmptyTab tab={activeTab} />
              ) : null}
              {activeTab !== "Comments" && visibleResources.length > 0 && !profile.hasMore ? (
                <div className="px-5 pt-8 pb-24 text-center text-xs text-[var(--student-text-muted)]">
                  <span className="mx-auto mb-3 block h-px w-8 bg-[var(--student-border)]" />
                  You have reached the end of {activeTab.toLowerCase()}.
                </div>
              ) : null}
              {activeTab !== "Comments" && (page > 1 || profile.hasMore) ? <nav aria-label="Profile posts pagination" className="flex items-center justify-between gap-3 px-5 py-4">
                {page > 1 ? <Link href={`?tab=${activeTab.toLowerCase()}&page=${page - 1}`} className="text-sm font-semibold text-[var(--student-accent)]">Previous</Link> : <span />}
                {profile.hasMore ? <Link href={`?tab=${activeTab.toLowerCase()}&page=${page + 1}`} className="text-sm font-semibold text-[var(--student-accent)]">Next</Link> : null}
              </nav> : null}
            </div>
              </ProfilePostPanelController>
            }
            right={
              <ProfileRightRail profile={profile} isOwnProfile={viewingOwnProfile} />
            }
          />
        </div>
      </div>
    </div>
  );
}

export default async function PublicStudentProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ profileId: string }>;
  searchParams: Promise<{ tab?: string | string[]; page?: string }>;
}) {
  const { profileId } = await params;

  return (
    <StudentPublicProfileView
      profileId={profileId}
      searchParams={searchParams}
    />
  );
}
