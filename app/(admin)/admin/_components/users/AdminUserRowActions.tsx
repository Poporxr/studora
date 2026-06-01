"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Eye, MoreVertical } from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";
import {
  deactivateAdminUser,
  reactivateAdminUser,
  revokeAdminStudentVerification,
  suspendAdminUser,
  verifyAdminStudent,
} from "../../users/actions";
import { AdminConfirmModal } from "../AdminConfirmModal";

type ConfirmAction = {
  action: "deactivate" | "reactivate" | "revoke-verification" | "suspend" | "verify";
  title: string;
  description: string;
  confirmLabel: string;
  requireReason?: boolean;
  tone?: "danger" | "success" | "default";
};

type AdminUserStatus = "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

export function AdminUserRowActions({
  userId,
  userName,
  userStatus,
  canVerifyStudent = true,
  studentVerified = false,
}: {
  userId: string;
  userName: string;
  userStatus: AdminUserStatus;
  canVerifyStudent?: boolean;
  studentVerified?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const userHref = `/admin/users/${userId.toLowerCase()}`;
  const isActive = userStatus === "ACTIVE";
  const isSuspended = userStatus === "SUSPENDED";
  const isDeactivated = userStatus === "DEACTIVATED";
  const getMenuPosition = useCallback((): CSSProperties | null => {
    if (!buttonRef.current) {
      return null;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 144;

    return {
      left: Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12)),
      position: "fixed",
      top: Math.min(rect.bottom + 6, window.innerHeight - 150),
    };
  }, []);

  const updatePosition = useCallback(() => {
    const nextStyle = getMenuPosition();

    if (nextStyle) {
      setMenuStyle(nextStyle);
    }
  }, [getMenuPosition]);

  function handleToggle() {
    if (open) {
      setOpen(false);
      return;
    }

    const nextStyle = getMenuPosition();

    if (nextStyle) {
      setMenuStyle(nextStyle);
    }

    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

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

  function handleConfirm(reason?: string) {
    if (!confirmAction) return;

    const action = confirmAction.action;
    const moderationReason = reason ?? "";

    startTransition(async () => {
      try {
        const result =
          action === "suspend"
            ? await suspendAdminUser(userId, moderationReason)
            : action === "reactivate"
              ? await reactivateAdminUser(userId)
              : action === "verify"
                ? await verifyAdminStudent(userId)
                : action === "revoke-verification"
                  ? await revokeAdminStudentVerification(userId, moderationReason)
                  : await deactivateAdminUser(userId, moderationReason);

        setConfirmAction(null);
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

  return (
    <>
      <div className="flex justify-center gap-1.5">
        <Link
          href={userHref}
          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
        >
          <Eye size={12.5} />
        </Link>

        <div className="relative" ref={menuRef}>
          <button
            ref={buttonRef}
            type="button"
            onClick={handleToggle}
            className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300"
          >
            <MoreVertical size={12.5} />
          </button>

          {open && menuStyle ? (
            <div
              className="z-50 w-36 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]"
              style={menuStyle}
            >
              <Link
                href={userHref}
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
              >
                View profile
              </Link>
              {canVerifyStudent && !studentVerified ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmAction({
                      action: "verify",
                      title: `Verify ${userName}?`,
                      description:
                        "This will mark the student as verified and show the verified badge across feeds and profile surfaces.",
                      confirmLabel: "Verify student",
                      tone: "success",
                    });
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-emerald-300 transition hover:bg-emerald-500/10"
                >
                  Verify
                </button>
              ) : null}
              {canVerifyStudent && studentVerified ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmAction({
                      action: "revoke-verification",
                      title: `Remove ${userName}'s verification?`,
                      description:
                        "This will remove the verified badge and notify the student with your guideline violation reason.",
                      confirmLabel: "Remove verification",
                      requireReason: true,
                      tone: "danger",
                    });
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  Remove verification
                </button>
              ) : null}
              {isActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmAction({
                      action: "suspend",
                      title: `Suspend ${userName}?`,
                      description:
                        "This will pause the user's access and notify them with your guideline violation reason.",
                      confirmLabel: "Suspend user",
                      requireReason: true,
                      tone: "danger",
                    });
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  Suspend
                </button>
              ) : null}
              {isSuspended || isDeactivated ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmAction({
                      action: "reactivate",
                      title: `Restore ${userName}?`,
                      description:
                        "This will restore the user's access and mark the account as active.",
                      confirmLabel: "Restore user",
                      tone: "success",
                    });
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-emerald-300 transition hover:bg-emerald-500/10"
                >
                  Restore
                </button>
              ) : null}
              {!isDeactivated ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmAction({
                      action: "deactivate",
                      title: `Deactivate ${userName}?`,
                      description:
                        "This will close the user's account access and notify them with your guideline violation reason.",
                      confirmLabel: "Deactivate user",
                      requireReason: true,
                      tone: "danger",
                    });
                  }}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
                >
                  Deactivate
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <AdminConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel={
          isPending ? "Working..." : (confirmAction?.confirmLabel ?? "Confirm")
        }
        requireReason={confirmAction?.requireReason}
        reasonLabel="Guideline violation"
        reasonPlaceholder="Describe what they violated. This will be sent by email and in-app notification."
        tone={confirmAction?.tone}
        onClose={() => {
          if (!isPending) {
            setConfirmAction(null);
          }
        }}
        onConfirm={handleConfirm}
      />
    </>
  );
}

