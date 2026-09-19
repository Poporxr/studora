import { SageClient } from "../tools/sage-client";

export default async function SagePage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; resourceId?: string; prefill?: string }>;
}) {
  const params = await searchParams;

  return (
    <SageClient
      initialSessionId={params.sessionId}
      initialResourceId={params.resourceId}
      initialPrompt={params.prefill}
    />
  );
}
