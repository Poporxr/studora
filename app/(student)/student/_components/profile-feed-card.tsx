"use client";

import type { StudentPublicProfileData, StudentPublicProfileResource } from "../user-profile/[profileId]/page";
import { StudentFeedCard, type StudentDashboardFeedItem } from "./student-feed-card";
import { openStudentProfilePostPanel } from "./profile-post-panel-controller";
import { writeStudentPostSnapshot } from "./student-post-transfer";

export function ProfileFeedCard({ profile, resource, viewerImageUrl, viewerInitials, viewerUserId }: {
  profile: Pick<StudentPublicProfileData, "name" | "handle" | "initials" | "isVerified" | "university" | "universityId" | "program" | "level">;
  resource: StudentPublicProfileResource;
  viewerImageUrl: string | null;
  viewerInitials: string;
  viewerUserId: string;
}) {
  const item: StudentDashboardFeedItem = {
    ...resource,
    authorProfileHref: resource.authorId ? `/student/user-profile/${resource.authorId}` : resource.href,
    authorVerified: profile.isVerified,
    category: resource.badge,
    code: resource.courseCode,
    departmentInitials: resource.authorInitials || profile.initials,
    departmentTone: "blue",
    departmentName: profile.program,
    universityName: profile.university,
    universityId: profile.universityId,
    levelLabel: profile.level,
    isPdf: resource.fileType === "PDF",
    meta: profile.program,
    time: resource.uploadedAt,
  };

  return <StudentFeedCard
    active={false}
    item={item}
    viewer={{ userId: viewerUserId, imageUrl: viewerImageUrl, initials: viewerInitials }}
    showUniversity
    onOpenPost={(post, options) => {
      writeStudentPostSnapshot(post);
      openStudentProfilePostPanel({ post, commentsActive: options?.commentsActive ?? false });
    }}
  />;
}
