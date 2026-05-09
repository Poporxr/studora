import { getStudentSearchData } from "@/lib/student-search";

import { StudentSearchClient } from "../_components/student-search-client";

export const dynamic = "force-dynamic";

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; tab?: string | string[] }>;
}) {
  const query = await searchParams;
  const initialQuery = getSearchParamValue(query.q) ?? "";
  const data = await getStudentSearchData(initialQuery);

  return (
    <StudentSearchClient
      data={data}
      initialQuery={initialQuery}
      initialTab={getSearchParamValue(query.tab) ?? "top"}
    />
  );
}
