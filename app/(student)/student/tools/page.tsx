import { SageClient } from "./sage-client";

export default async function StudentToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; resourceId?: string }>;
}) {
  const params = await searchParams;

  return (
    <SageClient
      initialSessionId={params.sessionId}
      initialResourceId={params.resourceId}
    />
  );
}
