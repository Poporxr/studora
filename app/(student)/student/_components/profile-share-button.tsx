"use client";
import { useState } from "react";
import { DropdownMenu } from "radix-ui";
import { Copy, MoreHorizontal, Share2 } from "lucide-react";

export function ProfileShareButton({
  name,
  userId,
}: {
  name: string;
  userId: string;
}) {
  const [status, setStatus] = useState("");
  async function share(copy = false) {
    const url = new URL(
      `/student/user-profile/${userId}`,
      window.location.origin,
    ).href;
    try {
      if (!copy && navigator.share)
        await navigator.share({ title: `${name} on Studora`, url });
      else {
        await navigator.clipboard.writeText(url);
        setStatus("Profile link copied");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setStatus("Could not share this profile. Please try again.");
    }
  }
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label="Profile actions"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--student-text)] hover:bg-[var(--student-surface-alt)]"
          >
            <MoreHorizontal size={20} />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-44 rounded-xl border border-[var(--student-border)] bg-[var(--student-surface)] p-1 text-sm text-[var(--student-text)] shadow-lg"
          >
            <DropdownMenu.Item
              onSelect={() => void share()}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 outline-none focus:bg-[var(--student-surface-alt)]"
            >
              <Share2 size={16} />
              Share profile
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => void share(true)}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 outline-none focus:bg-[var(--student-surface-alt)]"
            >
              <Copy size={16} />
              Copy profile link
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <span role="status" className="sr-only">
        {status}
      </span>
    </>
  );
}
