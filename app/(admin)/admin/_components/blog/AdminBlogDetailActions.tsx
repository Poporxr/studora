"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Archive,
  CalendarClock,
  Copy,
  Edit3,
  Eye,
  MoreVertical,
  Send,
  Trash2,
} from "lucide-react";

import { AdminConfirmModal } from "../AdminConfirmModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

type AdminBlogDetailActionsProps = {
  postSlug: string;
  postTitle: string;
  status: "Archived" | "Draft" | "Published" | "Scheduled";
};

export function AdminBlogDetailActions({
  postSlug,
  postTitle,
  status,
}: AdminBlogDetailActionsProps) {
  const [open, setOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isPublished = status === "Published";
  const isArchived = status === "Archived";

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  function requestConfirmation(action: ConfirmAction) {
    setOpen(false);
    setConfirmAction(action);
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <Link
          href={`/student/blog/${postSlug}`}
          className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
        >
          <Eye size={14} />
          Preview
        </Link>

        <button
          type="button"
          onClick={() =>
            requestConfirmation({
              title: isPublished ? "Unpublish this post?" : "Publish this post?",
              description: isPublished
                ? `${postTitle} will be removed from the public blog until it is published again.`
                : `${postTitle} will become visible on the public student blog.`,
              confirmLabel: isPublished ? "Unpublish post" : "Publish post",
              tone: isPublished ? "danger" : "success",
            })
          }
          className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
        >
          <Send size={14} />
          {isPublished ? "Unpublish" : "Publish"}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-[#25314d] bg-[#0b1120] px-3 text-[13px] font-medium text-slate-100 transition hover:border-indigo-500/25 hover:bg-[#10172a]"
            aria-label="More blog actions"
            aria-expanded={open}
          >
            <MoreVertical size={15} />
            More
          </button>

          {open ? (
            <div className="absolute right-0 top-12 z-50 w-48 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.3)]">
              <button className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                <Edit3 size={13} />
                Edit draft
              </button>
              <button
                type="button"
                onClick={() =>
                  requestConfirmation({
                    title: "Schedule this post?",
                    description:
                      "A scheduling dialog will be used here when publishing workflow is wired.",
                    confirmLabel: "Schedule post",
                    tone: "default",
                  })
                }
                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
              >
                <CalendarClock size={13} />
                Schedule post
              </button>
              <button className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                <Copy size={13} />
                Duplicate post
              </button>
              {!isArchived ? (
                <button
                  type="button"
                  onClick={() =>
                    requestConfirmation({
                      title: "Archive this post?",
                      description: `${postTitle} will be hidden from blog listings but kept in the editorial archive.`,
                      confirmLabel: "Archive post",
                      tone: "danger",
                    })
                  }
                  className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  <Archive size={13} />
                  Archive post
                </button>
              ) : null}
              <button
                type="button"
                onClick={() =>
                  requestConfirmation({
                    title: "Delete this post?",
                    description:
                      "This action will permanently remove the post from the editorial workspace once deletion is wired.",
                    confirmLabel: "Delete post",
                    tone: "danger",
                  })
                }
                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
              >
                <Trash2 size={13} />
                Delete post
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={confirmAction?.confirmLabel ?? "Confirm"}
        tone={confirmAction?.tone}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => setConfirmAction(null)}
      />
    </>
  );
}
