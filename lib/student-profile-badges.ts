// Profile achievements come from awarded badges, never from a default label.
export function getVisibleProfileBadges(
  badges: { name: string; kind: string; isActive: boolean }[],
  uploads: number,
) {
  return badges
    .filter((badge) => {
      if (!badge.isActive) return false;
      const needsUploads =
        badge.kind === "TOP_UPLOADER" ||
        badge.kind === "VERIFIED_CONTRIBUTOR" ||
        /top.*(upload|contribut)/i.test(badge.name);
      return !needsUploads || uploads > 0;
    })
    .map((badge) => badge.name);
}
