import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Script from "next/script";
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
import { ProfileTwoColumnLayout } from "../../profile/ProfileLayout";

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
  const courseCode = resource.course?.code ?? formatResourceType(resource.type);
  const description =
    resource.description ??
    `A ${formatResourceType(resource.type).toLowerCase()} resource for ${courseCode}.`;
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
    previewHref: `/student/resource/${resource.id}`,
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
    badge: formatResourceType(resource.type),
  };
}

async function getProfileResources(where: {
  authorId?: string;
  departmentId?: string;
}) {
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
        },
        take: 1,
      },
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
            formatResourceType(resource.type),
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
  }: {
    includeComments?: boolean;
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
        universityId: true,
        code: true,
        name: true,
        university: {
          select: {
            name: true,
            shortName: true,
          },
        },
      },
    });

    if (department) {
      const [resources, suggestedPeople] = await Promise.all([
        getProfileResources({ departmentId: department.id }),
        getSuggestedPeople({
          departmentId: department.id,
          universityId: department.universityId,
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
        university: department.university.shortName ?? department.university.name,
        program: department.name,
        level: topLevel,
        bio: `${department.name} resources and uploads shared across levels.`,
        isVerified: false,
        stats: getStats(resources),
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
        studentProfile: {
          select: {
            bio: true,
            universityId: true,
            department: {
              select: {
                id: true,
                code: true,
                name: true,
                university: {
                  select: {
                    name: true,
                    shortName: true,
                  },
                },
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
        getProfileResources({ authorId: user.id }),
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
          department?.university?.shortName ??
          department?.university?.name ??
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
        <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
          <p className="mb-3 text-[13px] font-extrabold text-slate-900 dark:text-white">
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
                className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 px-2 py-3 dark:bg-[var(--student-surface-alt)]"
              >
                <Icon className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                <span className="text-[15px] font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {value}
                </span>
                <span className="text-[10px] font-medium text-slate-400 dark:text-[var(--student-text-muted)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Achievements */}
        <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
          <p className="mb-3 text-[13px] font-extrabold text-slate-900 dark:text-white">
            Achievements
          </p>
          <div className="space-y-2">
            {achievementList.map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${bg}`}>
                  <Icon className={`h-4 w-4 ${color}`} strokeWidth={2.2} />
                </span>
                <span className="text-[12.5px] font-semibold text-slate-700 dark:text-[var(--student-text-muted)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Quick actions — only for own profile */}
        {isOwnProfile ? (
          <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
            <p className="mb-3 text-[13px] font-extrabold text-slate-900 dark:text-white">
              Quick actions
            </p>
            <div className="space-y-1">
              {quickActions.map(({ icon: Icon, label, href, description }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-[var(--student-surface-alt)]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--student-accent-soft)]">
                    <Icon className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-slate-900 dark:text-white">
                      {label}
                    </p>
                    <p className="truncate text-[11px] text-slate-400 dark:text-[var(--student-text-muted)]">
                      {description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* People you may know / Similar contributors */}
        <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[var(--student-accent)]" strokeWidth={2.4} />
            <p className="text-[13px] font-extrabold text-slate-900 dark:text-white">
              {isOwnProfile ? "People you may know" : "Similar contributors"}
            </p>
          </div>
          {profile.suggestedPeople.length > 0 ? (
            <div className="space-y-3">
              {profile.suggestedPeople.map((person) => (
                <Link key={person.id} href={person.href} className="flex items-center gap-2.5 rounded-lg transition hover:bg-slate-50 dark:hover:bg-[var(--student-surface-alt)]">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-black ring-1 ring-slate-200 dark:ring-[var(--student-border)] ${avatarTones[person.tone]}`}
                  >
                    {person.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold text-slate-900 dark:text-white">
                      {person.name}
                    </p>
                    <p className="truncate text-[10.5px] text-slate-400 dark:text-[var(--student-text-muted)]">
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
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-[12px] leading-5 text-slate-500 dark:bg-[var(--student-surface-alt)] dark:text-[var(--student-text-muted)]">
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
          <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                Profile strength
              </p>
              <span className="text-[12px] font-bold text-[var(--student-accent)]">72%</span>
            </div>
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[var(--student-surface-alt)]">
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
                        : "border border-slate-300 dark:border-[var(--student-border)]"
                    }`}
                  >
                    {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                  </span>
                  <span
                    className={`text-[11.5px] font-medium ${
                      done
                        ? "text-slate-400 line-through dark:text-[var(--student-text-muted)]"
                        : "text-slate-700 dark:text-[var(--student-text-muted)]"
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
    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/80 dark:border-[var(--student-border)] dark:bg-[var(--student-surface-alt)]">
      <div className="flex items-stretch">
        <div className="flex w-14 shrink-0 flex-col items-center justify-center border-r border-slate-100 bg-white py-4 dark:border-[var(--student-border)] dark:bg-[var(--student-surface)]">
          <span className="relative flex h-9 w-7 flex-col items-center justify-center rounded-[6px] bg-red-500 text-[8px] font-black leading-none text-white shadow-sm">
            <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-bl-[4px] rounded-tr-[6px] bg-red-300" />
            {resource.fileType.slice(0, 4)}
          </span>
        </div>

        <div className="min-w-0 flex-1 px-4 py-3">
          <p className="truncate text-[12px] font-bold text-slate-800 dark:text-slate-100">
            {resource.previewTitle}
          </p>
          <p className="mt-1 line-clamp-2 text-[11px] leading-[1.6] text-slate-500 dark:text-slate-400">
            {resource.previewBody}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end justify-center gap-1 border-l border-slate-100 px-4 py-3 text-[11px] font-medium text-slate-400 dark:border-[var(--student-border)] dark:text-[var(--student-text-soft)]">
          <span>{resource.fileSize}</span>
          <span>{resource.pages}</span>
        </div>
      </div>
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
      : "text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-[var(--student-text-soft)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text-muted)]"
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
    <article className="group relative border-b border-slate-100 px-4 py-4 transition-colors hover:bg-slate-50/60 dark:border-[var(--student-border)] dark:hover:bg-[var(--student-surface-alt)] sm:px-6">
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
                <span className="truncate text-[13.5px] font-extrabold text-slate-900 sm:text-[14px] dark:text-white">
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
                <span className="text-[12px] text-slate-400 dark:text-slate-500">
                  {uploaderHandle}
                </span>
                <span className="text-slate-300 dark:text-slate-600">.</span>
                <span className="text-[12px] text-slate-400 dark:text-slate-500">
                  {resource.uploadedAt}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {[resource.courseCode, resource.level].map((tag) => (
                  <span
                    key={tag}
                    className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--student-accent)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <Link
              href={resource.previewHref}
              aria-label="Preview resource"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-[var(--student-text-soft)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Link>
          </div>

          <Link href={resource.href} className="mt-2.5 block">
            <h2 className="text-[15px] font-extrabold leading-snug tracking-tight text-slate-900 sm:text-[17px] dark:text-white">
              {resource.title}
            </h2>
          </Link>
          <ExpandableDescription
            text={resource.description}
            className="mt-1.5 text-[13px] leading-[1.65] text-slate-500 dark:text-slate-400"
          />
          <Link href={resource.href} className="mt-2.5 block">
            <ResourceFilePreview resource={resource} />
          </Link>

          <div className="mt-3">
            <span className="inline-flex items-center text-[10px] font-black uppercase tracking-[0.1em] text-[var(--student-accent)]">
              {resource.badge}
            </span>
          </div>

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
              className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-700 dark:text-[var(--student-text-soft)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text-muted)]"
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
    <article className="grid grid-cols-[36px_minmax(0,1fr)] gap-3 border-b border-slate-100 px-4 py-4 transition-colors hover:bg-slate-50/60 dark:border-[var(--student-border)] dark:hover:bg-[var(--student-surface-alt)] sm:px-6">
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
  const [viewer, profile] = await Promise.all([
    providedViewer ? Promise.resolve(providedViewer) : requireStudentUser(),
    getPublicProfile(profileId, { includeComments: activeTab === "Comments" }),
  ]);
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

  return (
    <div className="min-h-[100dvh] bg-[var(--student-app-bg)] md:h-full md:min-h-0 md:overflow-hidden">
      <Script id="student-public-profile-scroll-chrome" strategy="afterInteractive">
        {`
          (() => {
            const header = document.getElementById("student-public-profile-topbar");
            const tabs = document.getElementById("student-public-profile-tabs");
            const root = document.getElementById("student-public-profile-root");
            if (!header || !root) return;

            const desktopScroller = document.getElementById("student-public-profile-left-scroll");
            const isDesktop = window.matchMedia("(min-width: 768px)").matches;
            const scrollElement = isDesktop && desktopScroller ? desktopScroller : window;
            let lastTop = scrollElement === window ? window.scrollY : scrollElement.scrollTop;
            let accumulated = 0;

            if (isDesktop) {
              tabs?.classList.remove("top-14");
              tabs?.classList.add("top-0");
            }

            const getTop = () => scrollElement === window ? window.scrollY : scrollElement.scrollTop;
            const onScroll = () => {
              const currentTop = Math.max(getTop(), 0);
              const delta = currentTop - lastTop;

              if (currentTop < 32) {
                accumulated = 0;
                header.classList.remove("-translate-y-full");
                header.classList.add("translate-y-0");
                if (!isDesktop) {
                  tabs?.classList.remove("top-0");
                  tabs?.classList.add("top-14");
                }
              } else if (Math.abs(delta) > 0) {
                const changed = (delta > 0 && accumulated < 0) || (delta < 0 && accumulated > 0);
                accumulated = changed ? delta : accumulated + delta;

                if (accumulated > 30) {
                  header.classList.add("-translate-y-full");
                  header.classList.remove("translate-y-0");
                  if (!isDesktop) {
                    tabs?.classList.remove("top-14");
                    tabs?.classList.add("top-0");
                  }
                  accumulated = 0;
                } else if (accumulated < -30) {
                  header.classList.remove("-translate-y-full");
                  header.classList.add("translate-y-0");
                  if (!isDesktop) {
                    tabs?.classList.remove("top-0");
                    tabs?.classList.add("top-14");
                  }
                  accumulated = 0;
                }
              }

              lastTop = currentTop;
            };

            scrollElement.addEventListener("scroll", onScroll, { passive: true });
          })();
        `}
      </Script>

      <div
        id="student-public-profile-root"
        className="min-h-[100dvh] bg-[var(--student-app-bg)] md:flex md:h-full md:min-h-0 md:flex-col md:overflow-hidden"
      >
        {/* Topbar */}
        <header
          id="student-public-profile-topbar"
          className="sticky top-0 z-40 translate-y-0 bg-white/95 backdrop-blur-xl transition-transform duration-300 ease-out dark:bg-[var(--student-shell)] md:border-b md:border-slate-200 md:dark:border-[var(--student-border)]"
        >
          <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-2 px-3 sm:px-4 xl:max-w-[1280px]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-extrabold leading-tight text-slate-900 dark:text-white">
                {profile.name}
              </p>
              <p className="truncate text-[12px] leading-tight text-slate-500 dark:text-slate-400">
                {profile.stats.uploads} uploads
              </p>
            </div>
            {isOwnProfile ? (
              <Link
                href="/student/settings"
                aria-label="Open settings"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
              >
                <Settings className="h-5 w-5" strokeWidth={2} />
              </Link>
            ) : (
              <button
                type="button"
                aria-label="More options"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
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
              <div className="relative h-[132px] w-full overflow-hidden bg-[linear-gradient(135deg,#e0e7ff_0%,#c7d2fe_42%,#ddd6fe_100%)] dark:bg-[linear-gradient(135deg,var(--student-surface-alt)_0%,var(--student-surface)_58%,var(--student-app-bg)_100%)] sm:h-[164px]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_24%,rgba(255,255,255,0.55),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(255,255,255,0.35),transparent_20%)]" />
              </div>

              <div className="relative px-4 pb-4 sm:px-6">
                <div className="relative -mt-[46px] mb-3 flex items-end justify-between">
                  {profile.imageUrl ? (
                    <ProfileImageZoom
                      src={profile.imageUrl}
                      alt={`${profile.name} profile image`}
                      width={100}
                      height={100}
                      className="h-[100px] w-[100px] rounded-full bg-[var(--student-accent-soft)] object-cover shadow-sm dark:bg-[var(--student-surface)]"
                    />
                  ) : (
                    <DefaultImage
                      alt={`${profile.name} profile image`}
                      variant="avatar"
                      initials={profile.initials}
                      tone="violet"
                      className="h-[100px] w-[100px] rounded-full bg-[var(--student-accent-soft)] shadow-sm dark:bg-[var(--student-surface)] [&>div>span]:text-[24px] [&>div>span]:font-black"
                    />
                  )}

                  <div className="mb-1 flex items-center gap-2">
                    {isOwnProfile ? (
                      <>
                        <Link
                          href="/student/settings"
                          aria-label="Open settings"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)]"
                        >
                          <Settings className="h-4 w-4" strokeWidth={2} />
                        </Link>
                        <Link
                          href="/student/settings/edit"
                          className="inline-flex h-9 items-center rounded-full bg-slate-900 px-5 text-[13px] font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-slate-900"
                        >
                          Edit profile
                        </Link>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Message ${profile.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-[var(--student-border)] dark:bg-[var(--student-surface)] dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)]"
                        >
                          <Mail className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          className="h-9 rounded-full bg-slate-900 px-5 text-[13px] font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-slate-900"
                        >
                          Follow
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-[20px] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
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
                <p className="mt-0.5 text-[14px] text-slate-500 dark:text-slate-400">
                  {profile.handle}
                </p>

                <p className="mt-3 text-[14px] leading-snug text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {profile.university}
                  </span>
                  {" . "}
                  {profile.program}
                  {" . "}
                  <span className="text-slate-500 dark:text-slate-400">
                    {profile.level}
                  </span>
                </p>

                <p className="mt-2 text-[14px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {profile.bio}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                  <span>
                    <strong className="font-extrabold text-slate-900 dark:text-white">
                      {profile.stats.uploads}
                    </strong>{" "}
                    <span className="text-slate-500 dark:text-slate-400">uploads</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-slate-900 dark:text-white">
                      {profile.stats.downloads}
                    </strong>{" "}
                    <span className="text-slate-500 dark:text-slate-400">downloads</span>
                  </span>
                  <span>
                    <strong className="font-extrabold text-slate-900 dark:text-white">
                      {profile.stats.saved}
                    </strong>{" "}
                    <span className="text-slate-500 dark:text-slate-400">saved</span>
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
              className="sticky top-14 z-30 grid grid-cols-3 bg-white/95 backdrop-blur-xl transition-[top] duration-300 ease-out dark:bg-[var(--student-shell)] md:top-0 md:border-b md:border-slate-200 md:dark:border-[var(--student-border)]"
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
                        ? "text-slate-900 dark:text-white"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-[var(--student-text-muted)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text)]"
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
              <ProfileRightRail profile={profile} isOwnProfile={isOwnProfile} />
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
