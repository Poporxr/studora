"use client";

import ReactDOM from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { MoreVertical } from "lucide-react";
import { $Enums } from "@/app/generated/prisma/browser";
import { AdminConfirmModal } from "../AdminConfirmModal";
import { updateResourceReportStatus } from "../../reports/actions";

type AdminReportRowActionsProps = {
  reportId: string;
  reporterHref: string;
  resourceHref: string;
  status: $Enums.ResourceReportStatus;
};

type PendingAction = {
  confirmLabel: string;
  description: string;
  nextStatus: $Enums.ResourceReportStatus;
  reasonLabel?: string;
  requireReason?: boolean;
  title: string;
  tone?: "danger" | "success" | "default";
};

const menuWidth = 192;
const viewportPadding = 12;
const menuGap = 8;

export function AdminReportRowActions({
  reportId,
  reporterHref,
  resourceHref,
  status,
}: AdminReportRowActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isPending, startTransition] = useTransition();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const detailsHref = `/admin/reports/${reportId}`;

  const updateMenuPosition = useCallback(() => {
    if (!buttonRef.current) return;

    const buttonRect = buttonRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight ?? 0;
    const spaceBelow = window.innerHeight - buttonRect.bottom;
    const shouldOpenAbove = menuHeight > 0 && spaceBelow < menuHeight + menuGap + viewportPadding;
    const top = shouldOpenAbove
      ? Math.max(viewportPadding, buttonRect.top - menuHeight - menuGap)
      : Math.min(
          buttonRect.bottom + menuGap,
          window.innerHeight - menuHeight - viewportPadding,
        );

    setMenuStyle({
      left: Math.min(
        Math.max(viewportPadding, buttonRect.right - menuWidth),
        window.innerWidth - menuWidth - viewportPadding,
      ),
      top,
    });
  }, []);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        !menuRef.current?.contains(event.target as Node) &&
        !buttonRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!open) return;

    updateMenuPosition();
    const frame = window.requestAnimationFrame(updateMenuPosition);

    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open, updateMenuPosition]);

  function handleToggle() {
    if (!open) {
      updateMenuPosition();
    }
    setOpen((current) => !current);
  }

  function runAction(reason?: string) {
    if (!pendingAction || isPending) return;
    const action = pendingAction;
    setPendingAction(null);
    startTransition(async () => {
      await updateResourceReportStatus(reportId, action.nextStatus, reason);
      router.refresh();
    });
  }

  const canReview = status !== $Enums.ResourceReportStatus.REVIEWING;
  const canClose = status !== $Enums.ResourceReportStatus.RESOLVED;
  const canDismiss = status !== $Enums.ResourceReportStatus.DISMISSED;
  const canReopen = status !== $Enums.ResourceReportStatus.OPEN;

  const menu = open
    ? ReactDOM.createPortal(
        <div
          ref={menuRef}
          style={{
            position: "fixed",
            left: menuStyle.left,
            top: menuStyle.top,
            zIndex: 99999,
          }}
          className="w-48 rounded-[12px] border border-[#25314d] bg-[#0b1120] p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.28)]"
        >
          <Link
            href={detailsHref}
            className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
            onClick={() => setOpen(false)}
          >
            View details
          </Link>
          <Link
            href={resourceHref}
            className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
            onClick={() => setOpen(false)}
          >
            Open resource
          </Link>
          <Link
            href={reporterHref}
            className="block rounded-[9px] px-3 py-2 text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
            onClick={() => setOpen(false)}
          >
            View reporter
          </Link>

          <div className="my-1 h-px bg-[#25314d]" />

          {canReview && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPendingAction({
                  confirmLabel: "Start review",
                  description: "This report will be marked as reviewing and assigned to you.",
                  nextStatus: $Enums.ResourceReportStatus.REVIEWING,
                  title: "Start reviewing this report?",
                });
              }}
              className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-slate-200 transition hover:bg-white/[0.04]"
            >
              Mark reviewing
            </button>
          )}

          {canClose && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPendingAction({
                  confirmLabel: "Resolve report",
                  description: "Use this when the report was valid and moderation review is complete.",
                  nextStatus: $Enums.ResourceReportStatus.RESOLVED,
                  reasonLabel: "Resolution note",
                  requireReason: true,
                  title: "Resolve this report?",
                  tone: "success",
                });
              }}
              className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-emerald-300 transition hover:bg-emerald-500/10"
            >
              Resolve
            </button>
          )}

          {canDismiss && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPendingAction({
                  confirmLabel: "Dismiss report",
                  description: "Use this when the report is not actionable or does not violate policy.",
                  nextStatus: $Enums.ResourceReportStatus.DISMISSED,
                  reasonLabel: "Dismissal note",
                  requireReason: true,
                  title: "Dismiss this report?",
                  tone: "danger",
                });
              }}
              className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-rose-300 transition hover:bg-rose-500/10"
            >
              Dismiss
            </button>
          )}

          {canReopen && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPendingAction({
                  confirmLabel: "Reopen report",
                  description: "This report will return to the open moderation queue.",
                  nextStatus: $Enums.ResourceReportStatus.OPEN,
                  title: "Reopen this report?",
                });
              }}
              className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] text-amber-300 transition hover:bg-amber-500/10"
            >
              Reopen
            </button>
          )}
        </div>,
        document.body,
      )
    : null;

  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#25314d] bg-[#0b1120] text-slate-400 transition hover:border-indigo-500/25 hover:text-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
        aria-label="Report actions"
        aria-expanded={open}
      >
        <MoreVertical size={12.5} />
      </button>

      {menu}

      <AdminConfirmModal
        open={Boolean(pendingAction)}
        title={pendingAction?.title ?? ""}
        description={pendingAction?.description ?? ""}
        confirmLabel={pendingAction?.confirmLabel ?? "Confirm"}
        reasonLabel={pendingAction?.reasonLabel}
        requireReason={pendingAction?.requireReason}
        tone={pendingAction?.tone}
        onClose={() => setPendingAction(null)}
        onConfirm={runAction}
      />
    </div>
  );
}
