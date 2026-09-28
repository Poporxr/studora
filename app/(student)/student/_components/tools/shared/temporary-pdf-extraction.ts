"use client";

import { useEffect, useRef, useState } from "react";

type TemporaryPdfChunk = {
  content?: unknown;
  text?: unknown;
};

export type TemporaryPdfStatus =
  | "idle"
  | "uploading"
  | "processing"
  | "preparing"
  | "ready"
  | "failed";

type TemporaryPdfExtractionResponse = {
  chunk_count?: number;
  chunks?: TemporaryPdfChunk[];
  error?: string;
  page_count?: number;
  pageCount?: number;
  status?: string;
  warnings?: string[];
  sessionId?: string;
  persistedSessionId?: string;
};

function getChunkText(chunk: TemporaryPdfChunk) {
  if (typeof chunk.text === "string") return chunk.text.trim();
  if (typeof chunk.content === "string") return chunk.content.trim();

  return "";
}

export async function extractTemporaryPdfText({
  file,
  source,
  signal,
  onProgress,
  onStage,
}: {
  file: File;
  source: string;
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
  onStage?: (stage: "uploading" | "processing") => void;
}) {
  signal?.throwIfAborted();
  onStage?.("uploading");
  const presignResponse = await fetch("/api/student/tools/pdf-temporary-extraction/presign", {
    signal,
    body: JSON.stringify({
      fileName: file.name,
      fileSize: file.size,
    }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const presignPayload = (await presignResponse.json().catch(() => null)) as
    | { error?: string; fileKey?: string; uploadHeaders?: Record<string, string>; uploadUrl?: string }
    | null;

  if (!presignResponse.ok || !presignPayload?.uploadUrl || !presignPayload.fileKey) {
    throw new Error(presignPayload?.error ?? "Could not prepare this PDF for upload.");
  }

  if (onProgress) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      const cleanup = () => signal?.removeEventListener("abort", abort);
      xhr.open("PUT", presignPayload.uploadUrl!);
      for (const [header, value] of Object.entries(presignPayload.uploadHeaders ?? {})) xhr.setRequestHeader(header, value);
      xhr.upload.onprogress = event => { if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100)); };
      xhr.onload = () => { cleanup(); if (xhr.status >= 200 && xhr.status < 300) resolve(); else reject(new Error("Could not upload this PDF. Try again.")); };
      xhr.onerror = () => { cleanup(); reject(new Error("Could not upload this PDF. Check your connection.")); };
      xhr.onabort = () => { cleanup(); reject(new DOMException("Upload cancelled", "AbortError")); };
      if (signal?.aborted) { reject(new DOMException("Upload cancelled", "AbortError")); return; }
      signal?.addEventListener("abort", abort, { once: true });
      xhr.send(file);
    });
  } else {
    const uploadResponse = await fetch(presignPayload.uploadUrl, { body: file, headers: presignPayload.uploadHeaders, method: "PUT", signal });
    if (!uploadResponse.ok) throw new Error("Could not upload this PDF. Try again.");
  }
  signal?.throwIfAborted();
  onStage?.("processing");

  const response = await fetch("/api/student/tools/pdf-temporary-extraction", {
    signal,
    body: JSON.stringify({
      fileKey: presignPayload.fileKey,
      source,
    }),
    headers: { "Content-Type": "application/json" },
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
    sessionId: payload.sessionId ?? null,
    persistedSessionId: payload.persistedSessionId ?? null,
    warnings: payload.warnings ?? [],
  };
}

export function getTemporaryPdfStatusLabel(status: TemporaryPdfStatus) {
  if (status === "uploading") return "Uploading PDF...";
  if (status === "processing") return "Processing PDF...";
  if (status === "preparing") return "Preparing content...";
  if (status === "ready") return "PDF ready";
  if (status === "failed") return "Processing failed";

  return "";
}

export function useTemporaryPdfPreparation(source: string) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [persistedSessionId, setPersistedSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<TemporaryPdfStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const requestRef = useRef(0);

  const stopProgress = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopProgress();
  }, []);

  const clear = () => {
    requestRef.current += 1;
    stopProgress();
    setFile(null);
    setText("");
    setSessionId(null);
    setPersistedSessionId(null);
    setStatus("idle");
    setProgress(0);
    setError(null);
  };

  const prepare = async (nextFile: File) => {
    if (
      nextFile.type !== "application/pdf" &&
      !nextFile.name.toLowerCase().endsWith(".pdf")
    ) {
      clear();
      setStatus("failed");
      setError("Only PDF files are supported right now.");
      return;
    }

    const requestId = requestRef.current + 1;

    requestRef.current = requestId;
    stopProgress();
    setFile(nextFile);
    setText("");
    setSessionId(null);
    setPersistedSessionId(null);
    setStatus("uploading");
    setProgress(8);
    setError(null);

    timerRef.current = window.setInterval(() => {
      setProgress((current) => {
        const next = Math.min(current + (current < 45 ? 7 : current < 78 ? 4 : 2), 88);

        if (next >= 76) {
          setStatus("preparing");
        } else if (next >= 34) {
          setStatus("processing");
        }

        return next;
      });
    }, 650);

    try {
      const extracted = await extractTemporaryPdfText({
        file: nextFile,
        source,
      });

      if (requestRef.current !== requestId) return;

      setText(extracted.text);
      setSessionId(extracted.sessionId);
      setPersistedSessionId(extracted.persistedSessionId);
      setStatus("ready");
      setProgress(100);
    } catch (caughtError) {
      if (requestRef.current !== requestId) return;

      setText("");
      setSessionId(null);
      setPersistedSessionId(null);
      setStatus("failed");
      setProgress(0);
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not process this PDF.",
      );
    } finally {
      if (requestRef.current === requestId) {
        stopProgress();
      }
    }
  };

  return {
    clear,
    error,
    file,
    isProcessing:
      status === "uploading" ||
      status === "processing" ||
      status === "preparing",
    prepare,
    progress,
    status,
    text,
    sessionId,
    persistedSessionId,
  };
}
