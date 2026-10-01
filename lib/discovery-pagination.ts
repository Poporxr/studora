const PAGE_SIZE = 16;

// Keep scope priority across pages, rather than re-ranking a capped result set.
export async function getDiscoveryPage<T>(
  read: (rank: number, skip: number, take: number) => Promise<T[]>,
  cursor?: string | null,
  scopeCount = 4,
) {
  let rank = 0;
  let offset = 0;
  if (cursor) {
    const match = /^(\d+):(\d+)$/.exec(cursor);
    if (!match || Number(match[1]) >= scopeCount || Number(match[2]) > 1000000)
      throw new Error("Invalid discovery cursor");
    rank = Number(match[1]);
    offset = Number(match[2]);
  }
  const items: T[] = [];
  while (rank < scopeCount) {
    const remaining = PAGE_SIZE - items.length;
    const rows = await read(rank, offset, remaining + 1);
    items.push(...rows.slice(0, remaining));
    if (rows.length > remaining)
      return { items, nextCursor: `${rank}:${offset + remaining}` };
    rank += 1;
    offset = 0;
    if (items.length === PAGE_SIZE && rank < scopeCount)
      return { items, nextCursor: `${rank}:0` };
  }
  return { items, nextCursor: null };
}
