type RankedResource = {
  id: string;
  authorId: string | null;
  courseId: string | null;
  createdAt: Date;
  publishedAt: Date | null;
  bookmarkCount: number;
  downloadCount: number;
  reactionCount: number;
  course: { departmentId: string | null; levelId: string | null } | null;
};

/** Rank only the fetched chronological page; never change its pagination boundary. */
export function rankForYouPage<T extends RankedResource>(items: T[], preferences: {
  departmentId?: string | null;
  levelId?: string | null;
  courseIds: string[];
}, now = Date.now()): T[] {
  const enrolled = new Set(preferences.courseIds);
  const score = (item: T) => {
    const ageDays = Math.max(0, (now - (item.publishedAt ?? item.createdAt).getTime()) / 86_400_000);
    const engagement = Math.log1p(Math.max(0, item.bookmarkCount) * 3 + Math.max(0, item.downloadCount) * 2 + Math.max(0, item.reactionCount));
    return (item.courseId && enrolled.has(item.courseId) ? 6 : 0)
      + (preferences.departmentId && item.course?.departmentId === preferences.departmentId ? 3 : 0)
      + (preferences.levelId && item.course?.levelId === preferences.levelId ? 2 : 0)
      + 3 / (1 + ageDays / 7) + Math.min(engagement, 3);
  };
  const remaining = items.map((item) => ({ item, score: score(item) }))
    .sort((a, b) => b.score - a.score || b.item.createdAt.getTime() - a.item.createdAt.getTime() || b.item.id.localeCompare(a.item.id));
  const result: T[] = [];
  while (remaining.length) {
    const previous = result.at(-1)?.authorId;
    const alternative = previous ? remaining.findIndex(({ item }) => item.authorId !== previous) : 0;
    result.push(remaining.splice(alternative < 0 ? 0 : alternative, 1)[0].item);
  }
  return result;
}
