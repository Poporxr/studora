"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Eye, MoreVertical } from "lucide-react";
import { AdminConfirmModal } from "../AdminConfirmModal";

type ConfirmAction = {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "success" | "default";
};

export function AdminUserRowActions({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const userHref = `/admin/users/${userId.toLowerCase()}`;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  return (
    <>
      <div className="flex justify-end gap-1.5">
        <Link
          href={userHref}
          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
        >
          <Eye size={12.5} />
        </Link>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
          >
            <MoreVertical size={12.5} />
          </button>

          {open ? (
            <div className="absolute right-0 top-9 z-50 w-36 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]">
              <Link
                href={userHref}
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
              >
                View profile
              </Link>
              <button className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]">
                Edit user
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setConfirmAction({
                    title: `Suspend ${userName}?`,
                    description:
                      "This will pause the user's access to student tools, saved resources, and account activity until an admin restores access.",
                    confirmLabel: "Suspend user",
                    tone: "danger",
                  });
                }}
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
              >
                Suspend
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
