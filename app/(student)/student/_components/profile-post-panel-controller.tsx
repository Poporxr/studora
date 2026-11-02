"use client";

import { StudentDiscussionsLoading } from "./student-discussions-loading";
import dynamic from "next/dynamic";
import { MessageCircle } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import type { StudentPost } from "./student-post-data";

type ProfilePostPanelDetail = {
  commentsActive?: boolean;
  post?: StudentPost;
  postId?: string;
};

export const STUDENT_PROFILE_OPEN_POST_EVENT = "student-profile-open-post";

const StudentPostPage = dynamic(
  () => import("./student-post-page").then((mod) => mod.StudentPostPage),
  { ssr: false, loading: () => <StudentDiscussionsLoading /> },
);

export function openStudentProfilePostPanel(detail: ProfilePostPanelDetail) {
  window.dispatchEvent(
    new CustomEvent<ProfilePostPanelDetail>(STUDENT_PROFILE_OPEN_POST_EVENT, {
      detail,
    }),
  );
}

export function ProfilePostPanelController({
  children,
}: {
  children: ReactNode;
}) {
  const [selectedPost, setSelectedPost] =
    useState<ProfilePostPanelDetail | null>(null);
  useEffect(() => {
    function handleOpenPost(event: Event) {
      const detail = (event as CustomEvent<ProfilePostPanelDetail>).detail;
      if (detail?.post || detail?.postId) setSelectedPost(detail);
    }
    window.addEventListener(STUDENT_PROFILE_OPEN_POST_EVENT, handleOpenPost);
    return () => window.removeEventListener(STUDENT_PROFILE_OPEN_POST_EVENT, handleOpenPost);
  }, []);

  function closePost() {
    setSelectedPost(null);
  }

  return (
    <div className="min-w-0 md:h-full md:min-h-0">
      {children}
      {selectedPost ? (
        <Dialog.Root open onOpenChange={(open) => { if (!open) closePost(); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[85] bg-black/45 backdrop-blur-sm" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] z-[86] h-[min(82dvh,760px)] overflow-hidden rounded-[32px] bg-white outline-none dark:bg-[#111] sm:inset-x-auto sm:left-1/2 sm:bottom-auto sm:top-1/2 sm:w-[min(560px,calc(100vw-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
              <Dialog.Title className="sr-only">Discussions</Dialog.Title>
              <StudentPostPage key={selectedPost.post?.id ?? selectedPost.postId} postId={selectedPost.post?.id ?? selectedPost.postId!} initialPost={selectedPost.post} initialCommentsActive mode="comments" onClose={closePost} showRightRail={false} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}
    </div>
  );
}

export function ProfileCommentsButton({ postId, count }: { postId: string; count: number }) {
  return <button type="button" aria-label="Open discussions" onClick={() => openStudentProfilePostPanel({ postId, commentsActive: true })} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 text-xs text-[var(--student-text-muted)] hover:bg-[var(--student-surface-alt)]">
    <MessageCircle size={16} />{count > 0 ? <span>{count}</span> : null}
  </button>;
}
