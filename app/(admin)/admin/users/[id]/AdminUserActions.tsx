"use client";

import { useState } from "react";

import { AdminConfirmModal } from "../../_components/AdminConfirmModal";

type AdminUserActionsProps = {
  userName: string;
};

export function AdminUserActions({ userName }: AdminUserActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] bg-violet-600 px-4 text-[13px] font-semibold text-white shadow-[0_10px_24px_rgba(124,58,237,0.22)] transition hover:bg-violet-500">
          Edit User
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] border border-rose-500/25 bg-rose-500/8 px-4 text-[13px] font-semibold text-rose-300 transition hover:border-rose-400/40 hover:bg-rose-500/12"
        >
          Suspend User
        </button>
      </div>

      <AdminConfirmModal
        open={confirmOpen}
        title={`Suspend ${userName}?`}
        description="This will pause the user's access across the student workspace until an admin restores the account."
        confirmLabel="Suspend user"
        tone="danger"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => setConfirmOpen(false)}
      />
    </>
  );
}
