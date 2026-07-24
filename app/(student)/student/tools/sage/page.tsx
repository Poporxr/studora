import { redirect } from "next/navigation";

export default async function SageToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; resourceId?: string }>;
}) {
  const params = await searchParams;
  const search = new URLSearchParams();
  if (params.sessionId) search.set("sessionId", params.sessionId);
  if (params.resourceId) search.set("resourceId", params.resourceId);
  const query = search.toString();

  redirect(`/student/sage${query ? `?${query}` : ""}`);
}
