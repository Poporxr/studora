type TemporaryPdfChunk = {
  content?: unknown;
  text?: unknown;
};

type TemporaryPdfExtractionResponse = {
  chunk_count?: number;
  chunks?: TemporaryPdfChunk[];
  error?: string;
  page_count?: number;
  pageCount?: number;
  status?: string;
  warnings?: string[];
};

function getChunkText(chunk: TemporaryPdfChunk) {
  if (typeof chunk.text === "string") return chunk.text.trim();
  if (typeof chunk.content === "string") return chunk.content.trim();

  return "";
}

export async function extractTemporaryPdfText({
  file,
  source,
}: {
  file: File;
  source: string;
}) {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("source", source);

  const response = await fetch("/api/student/tools/pdf-temporary-extraction", {
    body: formData,
    method: "POST",
  });
  const payload = (await response.json().catch(() => null)) as
    | TemporaryPdfExtractionResponse
    | null;

  if (!response.ok || !payload) {
    throw new Error(payload?.error ?? "Could not extract this PDF.");
  }

  const text = (payload.chunks ?? [])
    .map(getChunkText)
    .filter(Boolean)
    .join("\n\n");

  if (!text.trim()) {
    throw new Error("No readable text was found in this PDF.");
  }

  return {
    pageCount: payload.pageCount ?? payload.page_count ?? null,
    status: payload.status ?? "READY",
    text,
    warnings: payload.warnings ?? [],
  };
}
