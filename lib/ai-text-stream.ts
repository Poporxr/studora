import type Groq from "groq-sdk";

type GroqChunkStream = AsyncIterable<Groq.Chat.Completions.ChatCompletionChunk>;

type StreamEvent =
  | { type: "start" }
  | { type: "delta"; text: string }
  | ({ type: "done"; text: string } & Record<string, unknown>);

/**
 * Turns a Groq streaming completion into a newline-delimited-JSON byte stream:
 * one `{"type":"delta","text":"..."}` line per token chunk, then a single
 * `{"type":"done","text":"<final text>", ...extra}` line once `finalize` has
 * run (so DB writes / post-processing happen exactly once, after the model
 * is done, without blocking the first byte the client sees).
 */
export function streamGroqCompletion({
  groqStream,
  fallbackText,
  finalize,
}: {
  groqStream: GroqChunkStream | null;
  fallbackText: (partialText: string) => string;
  finalize: (finalText: string) => Promise<Record<string, unknown>> | Record<string, unknown>;
}): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let cancelled = false;

  function writeEvent(controller: ReadableStreamDefaultController<Uint8Array>, event: StreamEvent) {
    if (cancelled) return;
    controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
  }

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      writeEvent(controller, { type: "start" });
      let full = "";

      if (groqStream) {
        try {
          for await (const chunk of groqStream) {
            if (cancelled) break;
            const delta = chunk.choices[0]?.delta?.content;
            if (delta) {
              full += delta;
              writeEvent(controller, { type: "delta", text: delta });
            }
          }
        } catch {
          // Model connection dropped mid-stream; fall through to the fallback below.
        }
      }

      if (cancelled) return;

      let finalText = full.trim();
      if (!finalText) {
        finalText = fallbackText(full);
      }

      let extra: Record<string, unknown> = {};
      try {
        extra = await finalize(finalText);
      } catch (error) {
        extra = {
          error: error instanceof Error ? error.message : "Failed to finalize response.",
        };
      }

      if (typeof extra.text === "string") {
        finalText = extra.text;
      }

      writeEvent(controller, { type: "done", text: finalText, ...extra });
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
      // The SDK stream exposes an abort controller; generators are closed by
      // breaking the loop above, without writing to a cancelled response.
      (groqStream as (GroqChunkStream & { controller?: AbortController }) | null)?.controller?.abort();
    },
  });
}

export function streamDoneCompletion(event: { text: string } & Record<string, unknown>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`${JSON.stringify({ type: "done", ...event })}\n`));
      controller.close();
    },
  });
}

export const STREAM_RESPONSE_HEADERS = {
  "Cache-Control": "private, no-store, no-transform",
  "Content-Type": "text/plain; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Accel-Buffering": "no",
} as const;
