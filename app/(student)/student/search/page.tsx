import { requireStudentUser } from "@/lib/auth/current-user";
import type { DiscoveryMode } from "../_components/student-search-types";
import { getStudentSearchData } from "@/lib/student-search";

import { StudentSearchClient } from "../_components/student-search-client";

export const dynamic = "force-dynamic";

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    tab?: string | string[];
    mode?: string;
  }>;
}) {
  const [query, viewer] = await Promise.all([
    searchParams,
    requireStudentUser(),
  ]);
  const initialQuery = getSearchParamValue(query.q) ?? "";
  const mode: DiscoveryMode =
    query.mode === "trending" || query.mode === "university"
      ? query.mode
      : "for-you";
  const data = await getStudentSearchData(initialQuery, {
    mode,
    excludeFollowing: !initialQuery && !query.tab,
  });

  return (
    <StudentSearchClient
      key={viewer.id}
      data={data}
      viewerId={viewer.id}
      initialMode={mode}
      initialSearchOpen={Boolean(initialQuery) || Boolean(query.tab)}
      initialQuery={initialQuery}
      initialTab={getSearchParamValue(query.tab) ?? "top"}
    />
  );
}
