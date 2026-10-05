import type { StudentSearchPageData } from "@/app/(student)/student/_components/student-search-types";

const pages = new Map<
  string,
  { data: StudentSearchPageData; expiresAt: number }
>();
const MAX_PAGES = 12;

export function readDiscoveryCache(viewerId: string, key: string) {
  const cacheKey = `${viewerId}:${key}`;
  const entry = pages.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    pages.delete(cacheKey);
    return null;
  }
  return entry.data;
}

export function writeDiscoveryCache(
  viewerId: string,
  key: string,
  data: StudentSearchPageData,
) {
  const cacheKey = `${viewerId}:${key}`;
  pages.delete(cacheKey);
  pages.set(cacheKey, { data, expiresAt: Date.now() + 120000 });
  if (pages.size > MAX_PAGES) {
    const oldest = pages.keys().next().value;
    if (oldest) pages.delete(oldest);
  }
}
