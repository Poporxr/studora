"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Ellipsis } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import {
  deactivateAdminUser,
  reactivateAdminUser,
  suspendAdminUser,
} from "../../users/actions";
import { AdminConfirmModal } from "../AdminConfirmModal";

type AdminUserActionsProps = {
  layout?: "buttons" | "dropdown";
  userId: string;
  userName: string;
  userStatus: AdminUserStatus;
};

type AdminUserStatus = "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

type PendingUserAction = {
  action: "deactivate" | "reactivate" | "suspend";
  confirmLabel: string;
  description: string;
  title: string;
  tone: "danger" | "success";
};

export function AdminUserActions({
  layout = "buttons",
  userId,
  userName,
  userStatus,
}: AdminUserActionsProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingUserAction | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isActive = userStatus === "ACTIVE";
  const isSuspended = userStatus === "SUSPENDED";
  const isDeactivated = userStatus === "DEACTIVATED";

  function requestAction(action: PendingUserAction) {
    setMenuOpen(false);
    setPendingAction(action);
    setConfirmOpen(true);
  }

  function handleConfirm() {
    if (!pendingAction) return;

    const action = pendingAction.action;

    startTransition(async () => {
      try {
        const result =
          action === "suspend"
            ? await suspendAdminUser(userId)
            : action === "reactivate"
              ? await reactivateAdminUser(userId)
              : await deactivateAdminUser(userId);

        setConfirmOpen(false);
        setPendingAction(null);
        router.refresh();
        showToast({
          description: result.message,
          title: "User updated",
          variant: "success",
        });
      } catch (error) {
        showToast({
          description:
            error instanceof Error
              ? error.message
              : "The user action could not be completed.",
          title: "Action failed",
          variant: "error",
        });
      }
    });
  }

  const actionItems: PendingUserAction[] = [
    ...(isActive
      ? [
          {
            action: "suspend" as const,
            confirmLabel: "Suspend user",
            description:
              "This will pause the user's access across the student workspace until an admin restores the account.",
            title: `Suspend ${userName}?`,
            tone: "danger" as const,
          },
        ]
      : []),
    ...(isSuspended || isDeactivated
      ? [
          {
            action: "reactivate" as const,
            confirmLabel: "Restore user",
            description:
              "This will restore the user's access and mark the account as active.",
            title: `Restore ${userName}?`,
            tone: "success" as const,
          },
        ]
      : []),
    ...(!isDeactivated
      ? [
          {
            action: "deactivate" as const,
            confirmLabel: "Deactivate user",
            description:
              "This will close the user's account access without deleting their platform records.",
            title: `Deactivate ${userName}?`,
            tone: "danger" as const,
          },
        ]
      : []),
  ];

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  const actionButtons = actionItems.map((item) => {
    const isDanger = item.tone === "danger";

    return (
      <button
        key={item.action}
        type="button"
        onClick={() => requestAction(item)}
        className={
          layout === "dropdown"
            ? `flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] transition ${
                isDanger
                  ? "text-rose-300 hover:bg-rose-500/10"
                  : "text-emerald-300 hover:bg-emerald-500/10"
              }`
            : `inline-flex h-10 items-center justify-center gap-2 rounded-[11px] border px-4 text-[13px] font-semibold transition ${
                isDanger
                  ? "border-rose-500/25 bg-rose-500/8 text-rose-300 hover:border-rose-400/40 hover:bg-rose-500/12"
                  : "border-emerald-500/25 bg-emerald-500/8 text-emerald-300 hover:border-emerald-400/40 hover:bg-emerald-500/12"
              }`
        }
      >
        {item.confirmLabel.replace(" user", "")}
      </button>
    );
  });

  function closeConfirm() {
    if (!isPending) {
      setConfirmOpen(false);
      setPendingAction(null);
    }
  }

  const modal = (
    <AdminConfirmModal
      open={confirmOpen}
      title={pendingAction?.title ?? ""}
      description={pendingAction?.description ?? ""}
      confirmLabel={
        isPending ? "Working..." : (pendingAction?.confirmLabel ?? "Confirm")
      }
      tone={pendingAction?.tone}
      onClose={closeConfirm}
      onConfirm={handleConfirm}
    />
  );

  if (layout === "dropdown") {
    return (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#26314f] bg-[#0b1120] px-3.5 text-[13px] font-medium text-slate-100 transition hover:border-violet-500/30 hover:bg-[#10172a]"
        >
          <Ellipsis size={15} />
          Actions
        </button>

        {menuOpen ? (
          <div className="absolute right-0 top-11 z-50 w-44 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.3)]">
            {actionButtons}
          </div>
        ) : null}

        {modal}
      </div>
    );
  }

  return (
    <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {actionButtons}
      </div>

      {modal}
    </>
  );
}
