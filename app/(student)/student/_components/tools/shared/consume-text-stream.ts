type DeltaEvent = { type: "delta"; text: string };
type DoneEvent = { type: "done"; text: string } & Record<string, unknown>;

/**
 * Reads the newline-delimited-JSON stream produced by `lib/ai-text-stream.ts`
 * on the server, calling `onDelta` as each token chunk arrives and resolving
 * with the final `done` event once the model (and any server-side
 * finalization, e.g. DB writes) has finished.
 */
export async function consumeNdjsonTextStream(
  response: Response,
  onDelta: (deltaText: string) => void,
): Promise<DoneEvent> {
  const reader = response.body?.getReader();

  if (!reader) {
    throw new Error("Streaming is not supported in this browser.");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let doneEvent: DoneEvent | null = null;

  const consumeLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    const event = JSON.parse(trimmed) as DeltaEvent | DoneEvent;
    if (event.type === "delta") {
      onDelta(event.text);
    } else if (event.type === "done") {
      doneEvent = event;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    let newlineIndex = buffer.indexOf("\n");
    while (newlineIndex !== -1) {
      consumeLine(buffer.slice(0, newlineIndex));
      buffer = buffer.slice(newlineIndex + 1);
      newlineIndex = buffer.indexOf("\n");
    }
  }

  if (buffer.trim()) {
    consumeLine(buffer);
  }

  if (!doneEvent) {
    throw new Error("The response stream ended unexpectedly.");
  }

  return doneEvent;
}
