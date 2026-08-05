import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpFromLine,
  BarChart3,
  Bookmark,
  Check,
  Download,
  FileText,
  Heart,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  Settings,
  Repeat2,
  ShieldCheck,
  Star,
  UserPlus,
} from "lucide-react";

import {
  PostKind,
  ResourceStatus,
  ResourceVisibility,
} from "@/app/generated/prisma/client";
import { ConvexHttpClient } from "convex/browser";
import { requireStudentUser } from "@/lib/auth/current-user";
import prisma from "@/lib/prisma";
import {
  getLatestProfileImageUrls,
  getResolvedProfileImageUrl,
} from "@/lib/profile-images";
import { isUserApprovedVerified } from "@/lib/user-verifications";
import { api } from "@/convex/_generated/api";

import { DefaultImage } from "../../_components/default-image";
import { ExpandableDescription } from "../../_components/expandable-description";
import { LocalLikeButton } from "../../_components/local-like-button";
import { ProfilePostPanelController } from "../../_components/profile-post-panel-controller";
import { ProfilePostCommentsTrigger } from "../../_components/profile-post-comments-trigger";
import { ProfileImageZoom } from "../../_components/profile-image-zoom";
import { ProfileSocialPostBody } from "../../_components/profile-social-post-body";
import { ProfileSubscriptionControls } from "../../_components/profile-subscription-controls";
import { ProfileTwoColumnLayout } from "../../profile/ProfileLayout";
import { StudentDocumentThumbnail } from "../../_components/student-document-thumbnail";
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

const tabs = ["Uploads", "Liked", "Comments"] as const;

type ProfileTab = (typeof tabs)[number];

export type StudentPublicProfileResource = {
  id: string;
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
  pollOptions: { id: string; text: string; voteCount: number }[];
  quizOptions: { answerCount: number; id: string; text: string }[];
  viewerPollVoteOptionId: string | null;
  viewerQuizAnswer: { correctOptionId: string | null; isCorrect: boolean; optionId: string } | null;
};

type StudentPublicProfileComment = {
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
  id: string;
  name: string;
  handle: string;
  imageUrl: string | null;
  initials: string;
  university: string;
  program: string;
  level: string;
  bio: string;
  isVerified: boolean;
  stats: {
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
    previewHref: resource.kind === PostKind.RESOURCE ? `/student/resource/${resource.id}` : `/student/post/${resource.id}`,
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
}, viewerId?: string) {
  return prisma.resource.findMany({
    where: {
      ...visibleResourceWhere,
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
        },
        take: 1,
      },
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
    take: 24,
  });
}

async function mapProfileResources(
  resources: ProfileResourceRecord[],
) {
  const authorIds = resources
    .map((resource) => resource.author?.id)
    .filter(Boolean) as string[];
  const profileImageUrls = await getLatestProfileImageUrls(authorIds);
  const mappedResources = resources.slice(0, 12).map((resource) =>
    mapResource(resource, profileImageUrls),
  );

  return mappedResources;
}

function getStats(resources: ProfileResourceRecord[]) {
  const downloads = resources.reduce(
    (total, resource) => total + (resource.downloadCount || resource._count.downloads),
    0,
  );
  const saved = resources.reduce(
    (total, resource) => total + (resource.bookmarkCount || resource._count.bookmarks),
    0,
  );

  return {
    uploads: formatCompactNumber(resources.length),
    downloads: formatCompactNumber(downloads),
    saved: formatCompactNumber(saved),
  };
}

async function getProfileComments(authorUserId: string): Promise<StudentPublicProfileComment[]> {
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

    return visibleComments
      .map((comment) => {
        const resource = resourcesById.get(comment.resourceId);

        if (!resource) {
          return null;
        }

        return {
          id: comment._id,
          body: comment.body,
          likes: "0",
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
    viewerId,
  }: {
    includeComments?: boolean;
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
        getProfileResources({ departmentId: department.id }, viewerId),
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
        name: `${department.name} Dept.`,
        handle: `@${department.code.toLowerCase()}`,
        imageUrl: null,
        initials: getInitials(department.code),
        university: "Multiple Universities",
        program: department.name,
        level: topLevel,
        bio: `${department.name} resources and uploads shared across levels.`,
        isVerified: false,
        stats: getStats(resources),
        social: { amISubscribed: false, subscribers: 0, subscriptions: 0 },
        badges: [`Top Uploader in ${department.code}`],
        resources: await mapProfileResources(resources),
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
        _count: { select: { followers: true, following: true } },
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
        getProfileResources({ authorId: user.id }, viewerId),
        includeComments ? getProfileComments(user.id) : Promise.resolve([]),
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
      const [isVerified, profileImageUrls] = await Promise.all([
        isUserApprovedVerified(user.id),
        getLatestProfileImageUrls([user.id]),
      ]);

      return {
        id: user.id,
        name,
        handle: user.username ? `@${user.username}` : getHandle(name),
        imageUrl: getResolvedProfileImageUrl({
          fallbackUrl: user.imageUrl,
          latestImageUrls: profileImageUrls,
          userId: user.id,
        }),
        initials: getInitials(name),
        university:
          university?.shortName ??
          university?.name ??
          "University",
        program: department?.name ?? "Shared Resources",
        level:
          user.studentProfile?.level?.code ??
          user.studentProfile?.level?.name ??
          "All levels",
        bio:
          user.studentProfile?.bio ??
          "Student contributor on Studora.",
        isVerified,
        stats: getStats(resources),
        social: {
          amISubscribed: user.id === viewerId ? false : user.followers.length > 0,
          subscribers: user._count.followers,
          subscriptions: user._count.following,
        },
        badges: [
          ...(isVerified ? ["Verified Contributor"] : []),
          department?.code ? `Top Uploader in ${department.code}` : "Top Uploader",
        ],
        resources: await mapProfileResources(resources),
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

const achievementList: Array<{
  icon: LucideIcon;
  label: string;
  color: string;
  bg: string;
}> = [];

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
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Uploads", value: profile.stats.uploads, icon: FileText },
              { label: "Downloads", value: profile.stats.downloads, icon: Download },
              { label: "Saved", value: profile.stats.saved, icon: Bookmark },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-1 rounded-[10px] bg-[var(--student-surface-alt)] px-2 py-3"
              >
                <Icon className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                <span className="text-[15px] font-extrabold tabular-nums text-[var(--student-text)]">
                  {value}
                </span>
                <span className="text-[10px] font-medium text-[var(--student-text-muted)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Achievements */}
        <section className="rounded-[14px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4">
          <p className="mb-3 text-[13px] font-extrabold text-[var(--student-text)]">
            Achievements
          </p>
          <div className="space-y-2">
            {achievementList.map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${bg}`}>
                  <Icon className={`h-4 w-4 ${color}`} strokeWidth={2.2} />
                </span>
                <span className="text-[12.5px] font-semibold text-[var(--student-text-muted)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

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

// ── FEED COMPONENTS ───────────────────────────────────────────────────────────

function ResourceFilePreview({
  resource,
}: {
  resource: StudentPublicProfileResource;
}) {
  return (
    <div className="mt-3">
      <StudentDocumentThumbnail
        fileUrl={resource.href} // Assuming resource.href is or can act as the file URL for thumbnail if available, or we just rely on type.
        thumbnailUrl={undefined}
        fileType={resource.fileType}
        title={`${resource.title}${resource.fileType.toLowerCase().includes('pdf') ? '.pdf' : ''}`}
        fileSize={resource.fileSize}
        pages={resource.pages}
        variant="feed"
      />
    </div>
  );
}

function FeedAction({
  icon: Icon,
  label,
  accent,
  href,
}: {
  icon: LucideIcon;
  label?: string;
  accent?: boolean;
  href?: string;
}) {
  const className = `group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold transition-all duration-150 ${
    accent
      ? "text-[var(--student-accent)] hover:bg-[var(--student-accent-soft)] hover:text-[var(--student-accent)]"
      : "text-[var(--student-text-soft)] hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text-muted)]"
  }`;
  const content = (
    <>
      <Icon
        className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 group-hover:scale-110"
        strokeWidth={2}
      />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label="Open post comments">
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
  );
}

function ProfileUploadCard({
  profile,
  resource,
  viewerImageUrl,
  viewerInitials,
  viewerUserId,
}: {
  profile: StudentPublicProfileData;
  resource: StudentPublicProfileResource;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
}) {
  const uploaderName = resource.author || profile.name;
  const uploaderHandle = resource.authorHandle || profile.handle;
  const uploaderInitials = resource.authorInitials || profile.initials;

  return (
    <article className="group relative border-b border-[var(--student-border)] px-4 py-4 transition-colors hover:bg-[var(--student-surface-alt)] sm:px-6">
      <div className="flex gap-3 sm:gap-4">
        {resource.authorImageUrl ? (
          <Image
            src={resource.authorImageUrl}
            alt={`${uploaderName} profile image`}
            width={44}
            height={44}
            className="h-12 w-12 shrink-0 rounded-2xl object-cover transition-transform duration-150 hover:scale-105 sm:rounded-[14px]"
            unoptimized
          />
        ) : (
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--student-accent)] text-[12px] font-black text-white transition-transform duration-150 hover:scale-105 sm:rounded-[14px]"
          >
            {uploaderInitials}
          </div>
        )}

        <div className="min-w-0 flex-1 pb-0.5">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="truncate text-[13.5px] font-extrabold text-[var(--student-text)] sm:text-[14px]">
                  {uploaderName}
                </span>
                {profile.isVerified ? (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)] text-white"
                    title="Verified student"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                ) : null}
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {uploaderHandle}
                </span>
                <span className="text-[var(--student-text-soft)]">·</span>
                <span className="text-[12px] text-[var(--student-text-muted)]">
                  {resource.uploadedAt}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {[resource.courseCode, resource.level].map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <Link
              href={resource.previewHref}
              aria-label="Preview resource"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Link>
          </div>

          {resource.kind === PostKind.RESOURCE ? (
            <>
              <Link href={resource.href} className="mt-2.5 block">
                <h2 className="text-[15px] font-extrabold leading-snug tracking-tight text-[var(--student-text)] sm:text-[17px]">
                  {resource.title}
                </h2>
              </Link>
              <ExpandableDescription
                text={resource.description}
                className="mt-1.5 text-[13px] leading-[1.65] text-[var(--student-text-muted)]"
              />
              <Link href={resource.href} className="mt-2.5 block">
                <ResourceFilePreview resource={resource} />
              </Link>
              <div className="mt-3">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-bold text-slate-600 dark:bg-white/[0.06] dark:text-slate-400">
                  {resource.badge}
                </span>
              </div>
            </>
          ) : (
            <ProfileSocialPostBody
              description={resource.description}
              kind={resource.kind}
              mediaUrl={resource.mediaUrl}
              pollOptions={resource.pollOptions}
              quizOptions={resource.quizOptions}
              resourceId={resource.id}
              title={resource.title}
              viewerPollVoteOptionId={resource.viewerPollVoteOptionId}
              viewerQuizAnswer={resource.viewerQuizAnswer}
            />
          )}

          <div className="mt-2 flex items-center gap-0.5">
            <ProfilePostCommentsTrigger
              profile={profile}
              resource={resource}
              viewerImageUrl={viewerImageUrl}
              viewerInitials={viewerInitials}
              viewerUserId={viewerUserId}
            />
            <FeedAction icon={Repeat2} label={resource.reposts} />
            <LocalLikeButton
              initialLabel={resource.likes}
              resourceId={resource.id}
              viewerUserId={viewerUserId}
              className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition-all duration-150 hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text-muted)]"
              iconClassName="h-[15px] w-[15px]"
            />
            <FeedAction icon={BarChart3} label={resource.views} />
            <span className="flex-1" />
            <FeedAction icon={Bookmark} accent />
            <FeedAction icon={ArrowUpFromLine} accent />
          </div>
        </div>
      </div>
    </article>
  );
}

function ProfileCommentAction({
  icon: Icon,
  label,
  href,
}: {
  icon: LucideIcon;
  label?: string;
  href?: string;
}) {
  const content = (
    <>
      <Icon className="h-4 w-4" strokeWidth={2} />
      {label ? <span className="tabular-nums">{label}</span> : null}
    </>
  );

  const className =
    "inline-flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-semibold text-[var(--student-text-soft)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]";

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className}>
      {content}
    </button>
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
      <div className="shrink-0">
        {profile.imageUrl ? (
          <Image
            src={profile.imageUrl}
            alt={`${profile.name} profile image`}
            width={36}
            height={36}
            className="h-10 w-10 rounded-full object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--student-accent)] text-[11px] font-black text-white">
            {profile.initials}
          </div>
        )}
      </div>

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
          <ProfileCommentAction
            icon={MessageCircle}
            label={comment.replyCount > 0 ? String(comment.replyCount) : undefined}
            href={comment.resourceHref}
          />
          <ProfileCommentAction icon={Repeat2} />
          <ProfileCommentAction icon={Heart} label={comment.likes} />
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
  searchParams: Promise<{ tab?: string | string[] }>;
  isOwnProfile?: boolean;
  viewer?: Awaited<ReturnType<typeof requireStudentUser>>;
}) {
  const query = await searchParams;
  const selectedTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const activeTab = tabs.find((tab) => tab.toLowerCase() === selectedTab) ?? "Uploads";
  const viewer = providedViewer ?? (await requireStudentUser());
  const profile = await getPublicProfile(profileId, {
    includeComments: activeTab === "Comments",
    viewerId: viewer.id,
  });
  if (!profile) {
    notFound();
  }
  const visibleResources = activeTab === "Uploads" ? profile.resources : [];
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
            {viewingOwnProfile ? null : (
              <StudentBackButton
                label="Go back"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold leading-tight text-[var(--student-text)]">
                {profile.name}
              </p>
              <p className="truncate text-[12px] leading-tight text-[var(--student-text-muted)]">
                {profile.stats.uploads} uploads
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
              <button
                type="button"
                aria-label="More options"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
              >
                <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
              </button>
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

            {/* Hero / banner */}
            <section className="mx-auto w-full max-w-[760px]">
              <div className="relative h-[132px] w-full overflow-hidden border-b border-[var(--student-border)] bg-[var(--student-surface)] sm:h-[164px]">
                <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(29,155,240,0.12),transparent_36%),linear-gradient(180deg,transparent,rgba(15,23,42,0.04))] dark:bg-[linear-gradient(135deg,rgba(29,155,240,0.14),transparent_38%),linear-gradient(180deg,transparent,rgba(255,255,255,0.03))]" />
              </div>

              <div className="relative px-4 pb-4 sm:px-6">
                <div className="relative -mt-[46px] mb-3 flex items-end justify-between">
                  {profile.imageUrl ? (
                    <ProfileImageZoom
                      src={profile.imageUrl}
                      alt={`${profile.name} profile image`}
                      width={100}
                      height={100}
                      className="h-[100px] w-[100px] rounded-full border-4 border-[var(--student-app-bg)] bg-[var(--student-accent-soft)] object-cover"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${profile.name} profile image`}
                      variant="avatar"
                      initials={profile.initials}
                      tone="violet"
                      className="h-[100px] w-[100px] rounded-full border-4 border-[var(--student-app-bg)] bg-[var(--student-accent-soft)] [&>div>span]:text-[24px] [&>div>span]:font-black"
                    />
                  )}

                  <div className="mb-1 flex items-center gap-2">
                    {viewingOwnProfile ? (
                      <>
                        <Link
                          href="/student/settings"
                          aria-label="Open settings"
                          className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                        >
                          <Settings className="h-4 w-4" strokeWidth={2} />
                        </Link>
                        <Link
                          href="/student/settings/edit"
                          className="inline-flex h-9 items-center rounded-[10px] bg-slate-950 px-5 text-[13px] font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-slate-950"
                        >
                          Edit profile
                        </Link>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Message ${profile.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-text)]"
                        >
                          <Mail className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <ProfileSubscriptionControls
                          initialSubscribed={profile.social.amISubscribed}
                          userId={profile.id}
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-[20px] font-extrabold leading-tight tracking-tight text-[var(--student-text)]">
                    {profile.name}
                  </h1>
                  {profile.isVerified ? (
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent)]"
                      title="Verified student"
                    >
                      <Check className="h-3 w-3 text-white" strokeWidth={3} />
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[14px] text-[var(--student-text-muted)]">
                  {profile.handle}
                </p>

                <p className="mt-3 text-[14px] leading-snug text-[var(--student-text-muted)]">
                  <span className="font-semibold text-[var(--student-text)]">
                    {profile.university}
                  </span>
                  {" · "}
                  {profile.program}
                  {" · "}
                  <span className="text-[var(--student-text-muted)]">
                    {profile.level}
                  </span>
                </p>

                <p className="mt-2 text-[14px] leading-relaxed text-[var(--student-text-muted)]">
                  {profile.bio}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                  <span>
                    <strong className="font-extrabold text-[var(--student-text)]">
                      {profile.stats.uploads}
                    </strong>{" "}
                    <span className="text-[var(--student-text-muted)]">uploads</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-[var(--student-text)]">
                      {profile.stats.downloads}
                    </strong>{" "}
                    <span className="text-[var(--student-text-muted)]">downloads</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-[var(--student-text)]">
                      {profile.stats.saved}
                    </strong>{" "}
                    <span className="text-[var(--student-text-muted)]">saved</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-[var(--student-text)]">
                      {profile.social.subscribers}
                    </strong>{" "}
                    <span className="text-[var(--student-text-muted)]">subscribers</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-[var(--student-text)]">
                      {profile.social.subscriptions}
                    </strong>{" "}
                    <span className="text-[var(--student-text-muted)]">subscriptions</span>
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.badges.map((badge) => {
                    const isVerificationBadge = badge === "Verified Contributor";
                    const BadgeIcon = isVerificationBadge ? ShieldCheck : Star;

                    return (
                      <span
                        key={badge}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isVerificationBadge
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                            : "bg-[var(--student-accent-soft)] text-[var(--student-accent)]"
                        }`}
                      >
                        <BadgeIcon className="h-3 w-3" strokeWidth={2.5} />
                        {badge}
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>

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
                    {tab}
                    {active ? (
                      <span className="absolute inset-x-8 bottom-0 h-[2px] rounded-t-full bg-[var(--student-accent)]" />
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            {/* Feed */}
            <div className="mx-auto w-full max-w-[760px] pb-[8rem] md:pb-24">
              {activeTab === "Uploads"
                ? visibleResources.map((resource) => (
                    <ProfileUploadCard
                      key={resource.id}
                      profile={profile}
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
              {activeTab === "Uploads" && visibleResources.length === 0 ? (
                <EmptyTab tab={activeTab} />
              ) : null}
              {activeTab === "Comments" && visibleComments.length === 0 ? (
                <EmptyTab tab={activeTab} />
              ) : null}
              {activeTab === "Liked" ? <EmptyTab tab={activeTab} /> : null}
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
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { profileId } = await params;

  return (
    <StudentPublicProfileView
      profileId={profileId}
      searchParams={searchParams}
    />
  );
}
