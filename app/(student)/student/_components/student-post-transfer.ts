import type {
  StudentDashboardFeedItem,
  StudentDashboardViewer,
} from "./student-feed-card";
import type { StudentPost } from "./student-post-data";
import type { StudentPostComment } from "./student-post-data";

const postSnapshotPrefix = "studora:post-snapshot:v3:";
const commentsSnapshotPrefix = "studora:comments-snapshot:v2:";
const postSnapshotIndexKey = "studora:post-snapshot:index:v1";
const commentsSnapshotIndexKey = "studora:comments-snapshot:index:v1";
const snapshotMaxAgeMs = 30_000;
const maxPostSnapshots = 24;
const maxCommentSnapshots = 16;
const maxStoredComments = 80;

type SnapshotEnvelope<T> = {
  savedAt: number;
  value: T;
};

function readSnapshot<T>(key: string): T | null {
  if (typeof window === "undefined") return null;

  try {
    const rawSnapshot = window.sessionStorage.getItem(key);
    if (!rawSnapshot) return null;

    const parsed = JSON.parse(rawSnapshot) as Partial<SnapshotEnvelope<T>> | T;

    if (
      parsed &&
      typeof parsed === "object" &&
      "savedAt" in parsed &&
      "value" in parsed
    ) {
      const savedAt = parsed.savedAt;
      if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || savedAt > Date.now() || Date.now() - savedAt >= snapshotMaxAgeMs) {
        window.sessionStorage.removeItem(key);
        return null;
      }

      return parsed.value as T;
    }

    return null;
  } catch {
    return null;
  }
}

function writeSnapshot<T>(key: string, value: T) {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    key,
    JSON.stringify({
      savedAt: Date.now(),
      value,
    } satisfies SnapshotEnvelope<T>),
  );
}

function rememberSnapshotKey(indexKey: string, key: string, maxEntries: number) {
  if (typeof window === "undefined") return;

  try {
    const rawIndex = window.sessionStorage.getItem(indexKey);
    const index = rawIndex ? (JSON.parse(rawIndex) as string[]) : [];
    const nextIndex = [key, ...index.filter((item) => item !== key)];

    for (const staleKey of nextIndex.slice(maxEntries)) {
      window.sessionStorage.removeItem(staleKey);
    }

    window.sessionStorage.setItem(
      indexKey,
      JSON.stringify(nextIndex.slice(0, maxEntries)),
    );
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

function compactLabelToNumber(label: string) {
  const normalized = label.trim().toLowerCase().replace(/,/g, "");
  const match = normalized.match(/^([\d.]+)\s*([km])?$/);

  if (!match) return 0;

  const value = Number(match[1]);
  if (!Number.isFinite(value)) return 0;

  if (match[2] === "m") return Math.round(value * 1_000_000);
  if (match[2] === "k") return Math.round(value * 1_000);

  return Math.round(value);
}

function getFileType(item: StudentDashboardFeedItem) {
  const fileName = item.previewTitle || item.title;
  const extension = fileName.split(".").pop();

  if (!extension || extension === fileName) return "PDF";

  return extension.slice(0, 5).toUpperCase();
}

export function buildStudentPostSnapshot({
  item,
  viewer,
}: {
  item: StudentDashboardFeedItem;
  viewer: StudentDashboardViewer;
}): StudentPost {
  const authorImageUrl =
    item.authorId &&
    item.authorId !== viewer.userId &&
    item.authorImageUrl &&
    viewer.imageUrl &&
    item.authorImageUrl === viewer.imageUrl
      ? null
      : item.authorImageUrl;

  return {
    id: item.id,
    authorMeta: item.meta,
    author: item.author,
    authorId: item.authorId,
    authorImageUrl,
    authorProfileHref: item.authorProfileHref,
    authorVerified: item.authorVerified,
    subscriptionBadge: item.subscriptionBadge,
    avatarInitials: item.departmentInitials,
    badge: item.badge,
    category: item.category,
    comments: item.comments,
    commentCount: compactLabelToNumber(item.comments),
    commentsList: [],
    courseTitle: item.code || item.category,
    description: item.description,
    fileName: item.previewTitle || item.title,
    fileSize: item.fileSize,
    fileType: getFileType(item),
    handle: item.authorHandle,
    likes: item.likes,
    viewerLiked: item.viewerLiked,
    viewerBookmarked: item.viewerBookmarked,
    pages: item.pages,
    postedAt: item.time,
    previewHref: item.previewHref,
    relatedResources: [],
    reposts: item.reposts,
    tags: [item.category, item.code, item.universityAbbreviation]
      .filter((tag): tag is string => Boolean(tag))
      .slice(0, 5),
    timestamp: item.meta,
    title: item.title,
    thumbnailUrl: item.thumbnailUrl ?? null,
    fileUrl: item.fileUrl,
    previewPages: item.previewPages,
    levelLabel: item.levelLabel,
    departmentName: item.departmentName,
    topContributors: [],
    universityId: item.universityId,
    universityName: item.universityName ?? item.universityAbbreviation ?? "Studora",
    views: item.views,
    viewerImageUrl: viewer.imageUrl,
    viewerSubscriptionBadge: viewer.subscriptionBadge,
    viewerInitials: viewer.initials,
    viewerUserId: viewer.userId,
    kind: item.kind,
    mediaUrl: item.mediaUrl ?? item.fileUrl ?? null,
    pollOptions: item.pollOptions ?? [],
    quizOptions: item.quizOptions ?? [],
    viewerPollVoteOptionId: item.viewerPollVoteOptionId ?? null,
    viewerQuizAnswer: item.viewerQuizAnswer ?? null,
  };
}

export function getPostSnapshotKey(postId: string, viewerUserId: string) {
  return `${postSnapshotPrefix}${encodeURIComponent(viewerUserId)}:${encodeURIComponent(postId)}`;
}

export function readStudentPostSnapshot(postId: string, viewerUserId: string) {
  if (!viewerUserId) return null;
  const post = readSnapshot<StudentPost>(getPostSnapshotKey(postId, viewerUserId));
  return post?.viewerUserId === viewerUserId && post.id === postId ? post : null;
}

export function writeStudentPostSnapshot(post: StudentPost) {
  if (typeof window === "undefined") return;

  try {
    if (!post.viewerUserId) return;
    const key = getPostSnapshotKey(post.id, post.viewerUserId);
    writeSnapshot(key, post);
    rememberSnapshotKey(postSnapshotIndexKey, key, maxPostSnapshots);
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

function getCommentsSnapshotKey(postId: string, viewerUserId: string) {
  return `${commentsSnapshotPrefix}${encodeURIComponent(viewerUserId)}:${encodeURIComponent(postId)}`;
}

export function readStudentCommentsSnapshot(postId: string, viewerUserId: string) {
  if (!viewerUserId) return null;
  const comments = readSnapshot<StudentPostComment[]>(getCommentsSnapshotKey(postId, viewerUserId));
  return Array.isArray(comments) ? comments : null;
}

export function clearStudentCommentsSnapshot(postId: string, viewerUserId: string) {
  try {
    window.sessionStorage.removeItem(getCommentsSnapshotKey(postId, viewerUserId));
  } catch {
    // Storage is optional.
  }
}

export function writeStudentCommentsSnapshot(
  postId: string,
  comments: StudentPostComment[],
  viewerUserId: string,
) {
  if (typeof window === "undefined" || !viewerUserId) return;

  try {
    const key = getCommentsSnapshotKey(postId, viewerUserId);
    writeSnapshot(key, comments.slice(0, maxStoredComments));
    rememberSnapshotKey(commentsSnapshotIndexKey, key, maxCommentSnapshots);
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

export function buildStudentFeedItem(post: StudentPost): StudentDashboardFeedItem {
  return {
    id: post.id,
    author: post.author,
    authorId: post.authorId,
    authorHandle: post.handle,
    authorImageUrl: post.authorImageUrl,
    authorProfileHref: post.authorProfileHref,
    authorVerified: post.authorVerified,
    subscriptionBadge: post.subscriptionBadge,
    badge: post.badge,
    category: post.category,
    code: post.courseTitle,
    comments: post.comments,
    description: post.description,
    departmentInitials: post.avatarInitials,
    departmentTone: "blue",
    departmentName: post.departmentName,
    levelLabel: post.levelLabel,
    universityName: post.universityName,
    universityId: post.universityId,
    fileSize: post.fileSize,
    fileUrl: post.fileUrl ?? post.mediaUrl,
    href: `/student/post/${post.id}`,
    isPdf: post.fileType === "PDF",
    likes: post.likes,
    viewerLiked: post.viewerLiked,
    viewerBookmarked: post.viewerBookmarked,
    meta: post.authorMeta,
    pages: post.pages,
    previewHref: post.previewHref,
    previewTitle: post.fileName,
    previewBody: post.description,
    previewPages: post.previewPages,
    thumbnailUrl: post.thumbnailUrl,
    reposts: post.reposts,
    time: post.postedAt,
    title: post.title,
    views: post.views,
    kind: post.kind,
    mediaUrl: post.mediaUrl,
    pollOptions: post.pollOptions,
    quizOptions: post.quizOptions,
    viewerPollVoteOptionId: post.viewerPollVoteOptionId,
    viewerQuizAnswer: post.viewerQuizAnswer,
  };
}
