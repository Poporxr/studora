"use client";

import { MessageCircle } from "lucide-react";

import { clientRateLimitedFetch } from "@/lib/client-rate-limit";
import type {
  StudentPublicProfileData,
  StudentPublicProfileResource,
} from "../user-profile/[profileId]/page";
import type { StudentPost, StudentPostComment } from "./student-post-data";
import {
  writeStudentCommentsSnapshot,
  writeStudentPostSnapshot,
} from "./student-post-transfer";
import { openStudentProfilePostPanel } from "./profile-post-panel-controller";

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

function buildProfilePostSnapshot({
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
}): StudentPost {
  return {
    id: resource.id,
    authorMeta: resource.level,
    author: resource.author || profile.name,
    authorId: resource.authorId,
    authorImageUrl: resource.authorImageUrl,
    authorProfileHref: `/student/user-profile/${resource.authorId ?? profile.id}`,
    authorVerified: profile.isVerified,
    avatarInitials: resource.authorInitials || profile.initials,
    badge: resource.badge,
    category: resource.courseCode,
    comments: resource.comments,
    commentCount: compactLabelToNumber(resource.comments),
    commentsList: [],
    courseTitle: resource.courseCode,
    description: resource.description,
    fileName: resource.previewTitle || resource.title,
    fileSize: resource.fileSize,
    fileType: resource.fileType,
    handle: resource.authorHandle || profile.handle,
    likes: resource.likes,
    pages: resource.pages,
    postedAt: resource.uploadedAt,
    previewHref: resource.previewHref,
    relatedResources: [],
    reposts: resource.reposts,
    tags: [resource.courseCode, resource.level, resource.badge].filter(Boolean),
    timestamp: resource.level,
    title: resource.title,
    topContributors: [],
    universityName: profile.university,
    views: resource.views,
    viewerImageUrl,
    viewerInitials,
    viewerUserId,
    kind: resource.kind,
    mediaUrl: resource.mediaUrl,
    pollOptions: resource.pollOptions,
    quizOptions: resource.quizOptions,
    viewerPollVoteOptionId: resource.viewerPollVoteOptionId,
    viewerQuizAnswer: resource.viewerQuizAnswer,
  };
}

export function ProfilePostCommentsTrigger({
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
  function openComments() {
    const post = buildProfilePostSnapshot({
      profile,
      resource,
      viewerImageUrl,
      viewerInitials,
      viewerUserId,
    });

    writeStudentPostSnapshot(post);
    openStudentProfilePostPanel({ commentsActive: true, post });

    const params = new URLSearchParams({ resourceId: post.id });
    void clientRateLimitedFetch(
      `/api/student/comments?${params.toString()}`,
      { cache: "no-store" },
      {
        dedupe: true,
        key: `student-comments:${post.id}`,
        limit: 80,
        minIntervalMs: 0,
        windowMs: 10_000,
      },
    )
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          comments?: StudentPostComment[];
        } | null;

        if (response.ok && payload?.comments) {
          writeStudentCommentsSnapshot(post.id, payload.comments);
        }
      })
      .catch(() => {});
  }

  return (
    <button
      type="button"
      onClick={openComments}
      className="group inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-700 dark:text-[var(--student-text-soft)] dark:hover:bg-[var(--student-surface-alt)] dark:hover:text-[var(--student-text-muted)]"
    >
      <MessageCircle
        className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 group-hover:scale-110"
        strokeWidth={2}
      />
      <span className="tabular-nums">{resource.comments}</span>
    </button>
  );
}
