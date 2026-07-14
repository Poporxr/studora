import { getPdfServiceSecret, getPdfServiceUrl } from "@/lib/pdf-processing-service";

export const EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5";
export const EMBEDDING_DIMENSIONS = 384;

// Keep small: the Render instance has limited memory, and a batch of texts is
// tokenized/embedded together in one pass, so a large batch is a memory spike,
// not just a slower request. 100 caused an OOM crash under real backfill load.
const MAX_BATCH_SIZE = 10;

function getEmbedTimeoutMs() {
  const raw = process.env.PDF_SERVICE_EMBED_TIMEOUT_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : 30_000;

  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30_000;
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  const secret = getPdfServiceSecret();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), getEmbedTimeoutMs());

  try {
    const response = await fetch(`${getPdfServiceUrl()}/embed`, {
      body: JSON.stringify({ texts }),
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
        "X-Internal-Job-Secret": secret,
      },
      method: "POST",
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => null)) as
      | { detail?: string; embeddings?: number[][]; error?: string }
      | null;

    if (!response.ok || !payload?.embeddings) {
      throw new Error(
        payload?.error || payload?.detail || `Embedding service returned ${response.status}.`,
      );
    }

    return payload.embeddings;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Embedding service timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/** Embeds one or more texts via the pdf-service's self-hosted model (BAAI/bge-base-en-v1.5, 768-dim). */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const batches: number[][][] = [];
  for (let start = 0; start < texts.length; start += MAX_BATCH_SIZE) {
    batches.push(await embedBatch(texts.slice(start, start + MAX_BATCH_SIZE)));
  }

  return batches.flat();
}

export async function embedText(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text]);
  return embedding;
}
