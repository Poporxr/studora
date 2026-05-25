import type {
  StudentDashboardFeedItem,
  StudentDashboardViewer,
} from "../home/student-dashboard-feed-client";
import type { StudentPost } from "./student-post-data";
import type { StudentPostComment } from "./student-post-data";

const postSnapshotPrefix = "studora:post-snapshot:v2:";
const commentsSnapshotPrefix = "studora:comments-snapshot:";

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
    topContributors: [],
    universityName: item.universityName ?? item.universityAbbreviation ?? "Studora",
    views: item.views,
    viewerImageUrl: viewer.imageUrl,
    viewerInitials: viewer.initials,
    viewerUserId: viewer.userId,
  };
}

export function getPostSnapshotKey(postId: string) {
  return `${postSnapshotPrefix}${postId}`;
}

export function readStudentPostSnapshot(postId: string) {
  if (typeof window === "undefined") return null;

  try {
    const rawSnapshot = window.sessionStorage.getItem(getPostSnapshotKey(postId));
    if (!rawSnapshot) return null;

    return JSON.parse(rawSnapshot) as StudentPost;
  } catch {
    return null;
  }
}

export function writeStudentPostSnapshot(post: StudentPost) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(getPostSnapshotKey(post.id), JSON.stringify(post));
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}

function getCommentsSnapshotKey(postId: string) {
  return `${commentsSnapshotPrefix}${postId}`;
}

export function readStudentCommentsSnapshot(postId: string) {
  if (typeof window === "undefined") return null;

  try {
    const rawSnapshot = window.sessionStorage.getItem(getCommentsSnapshotKey(postId));
    if (!rawSnapshot) return null;

    return JSON.parse(rawSnapshot) as StudentPostComment[];
  } catch {
    return null;
  }
}

export function writeStudentCommentsSnapshot(
  postId: string,
  comments: StudentPostComment[],
) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      getCommentsSnapshotKey(postId),
      JSON.stringify(comments),
    );
  } catch {
    // Session storage can be unavailable in restricted browser modes.
  }
}
