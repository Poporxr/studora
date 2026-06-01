"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

import type { StudentPost } from "./student-post-data";

type ProfilePostPanelDetail = {
  commentsActive?: boolean;
  post: StudentPost;
};

export const STUDENT_PROFILE_OPEN_POST_EVENT = "student-profile-open-post";

const StudentPostPage = dynamic(
  () => import("./student-post-page").then((mod) => mod.StudentPostPage),
  { ssr: false },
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
  const restoreScrollTopRef = useRef(0);

  useEffect(() => {
    function handleOpenPost(event: Event) {
      const detail = (event as CustomEvent<ProfilePostPanelDetail>).detail;
      if (!detail?.post) return;

      const scroller = document.getElementById("student-public-profile-left-scroll");
      restoreScrollTopRef.current =
        scroller && window.matchMedia("(min-width: 768px)").matches
          ? scroller.scrollTop
          : window.scrollY;
      setSelectedPost(detail);

      window.requestAnimationFrame(() => {
        if (scroller && window.matchMedia("(min-width: 768px)").matches) {
          scroller.scrollTop = 0;
        } else {
          window.scrollTo({ top: 0 });
        }
      });
    }

    window.addEventListener(STUDENT_PROFILE_OPEN_POST_EVENT, handleOpenPost);

    return () => {
      window.removeEventListener(STUDENT_PROFILE_OPEN_POST_EVENT, handleOpenPost);
    };
  }, []);

  function closePost() {
    setSelectedPost(null);

    window.requestAnimationFrame(() => {
      const scroller = document.getElementById("student-public-profile-left-scroll");
      const scrollTop = restoreScrollTopRef.current;

      if (scroller && window.matchMedia("(min-width: 768px)").matches) {
        scroller.scrollTop = scrollTop;
      } else {
        window.scrollTo({ top: scrollTop });
      }
    });
  }

  return (
    <div className="min-w-0 md:h-full md:min-h-0">
      <div className={selectedPost ? "hidden min-w-0" : "min-w-0"}>
        {children}
      </div>

      {selectedPost ? (
        <div className="min-h-[calc(100dvh-4rem)] min-w-0 animate-[student-post-panel-in_120ms_cubic-bezier(0.2,0.8,0.2,1)] md:h-full md:min-h-0">
          <StudentPostPage
            key={selectedPost.post.id}
            postId={selectedPost.post.id}
            initialPost={selectedPost.post}
            initialCommentsActive={selectedPost.commentsActive ?? true}
            mode="overlay"
            onClose={closePost}
            showRightRail={false}
          />
        </div>
      ) : null}
    </div>
  );
}
