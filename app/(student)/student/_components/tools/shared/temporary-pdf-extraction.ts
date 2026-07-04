"use client";

import { useEffect, useRef, useState } from "react";

export type TemporaryPdfStatus =
  | "idle"
  | "uploading"
  | "processing"
  | "preparing"
  | "ready"
  | "failed";

export function getTemporaryPdfStatusLabel(status: TemporaryPdfStatus) {
  if (status === "uploading") return "Uploading PDF...";
  if (status === "processing") return "Processing PDF...";
  if (status === "preparing") return "Preparing content...";
  if (status === "ready") return "PDF ready";
  if (status === "failed") return "Processing failed";

  return "";
}

function uploadFileToR2(
  uploadUrl: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type || "application/pdf");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onerror = () => reject(new Error("Network upload failed."));
    xhr.onabort = () => reject(new Error("Upload aborted."));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Storage upload failed with status ${xhr.status}.`));
      }
    };

    xhr.send(file);
  });
}

export function useTemporaryPdfPreparation(source: string) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [uploadedDocumentId, setUploadedDocumentId] = useState<string | null>(null);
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
    setUploadedDocumentId(null);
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
    setUploadedDocumentId(null);
    setStatus("uploading");
    setProgress(2);
    setError(null);

    try {
      // 1. Request presigned upload URL
      const presignRes = await fetch("/api/student/tools/pdf-temporary-extraction/presign", {
        body: JSON.stringify({
          fileName: nextFile.name,
          fileSize: nextFile.size,
          mimeType: nextFile.type || "application/pdf",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const presignPayload = await presignRes.json();

      if (!presignRes.ok || !presignPayload) {
        throw new Error(presignPayload?.error || "Could not generate upload URL.");
      }

      if (requestRef.current !== requestId) return;

      // 2. Upload file directly to R2 (progress maps to 0% - 20%)
      await uploadFileToR2(presignPayload.uploadUrl, nextFile, (percent) => {
        if (requestRef.current === requestId) {
          setProgress(Math.round(percent * 0.2));
        }
      });

      if (requestRef.current !== requestId) return;

      // 3. Trigger async conversion
      setProgress(20);
      setStatus("processing");
      const processRes = await fetch("/api/student/tools/pdf-temporary-extraction/process", {
        body: JSON.stringify({
          source,
          uploadedDocumentId: presignPayload.uploadedDocumentId,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const processPayload = await processRes.json();

      if (!processRes.ok || !processPayload) {
        throw new Error(processPayload?.error || "Could not trigger file processing.");
      }

      if (requestRef.current !== requestId) return;

      // 4. Poll status route (progress maps to 20% - 95%)
      let polledProgress = 20;
      timerRef.current = window.setInterval(async () => {
        try {
          const statusRes = await fetch(
            `/api/student/tools/pdf-temporary-extraction/status?id=${presignPayload.uploadedDocumentId}`,
            { cache: "no-store" },
          );
          const statusPayload = await statusRes.json();

          if (requestRef.current !== requestId) {
            stopProgress();
            return;
          }

          if (!statusRes.ok) {
            throw new Error(statusPayload?.error || "Polling failed.");
          }

          if (statusPayload.status === "ready") {
            stopProgress();
            setText(statusPayload.text);
            setUploadedDocumentId(statusPayload.uploadedDocumentId);
            setStatus("ready");
            setProgress(100);
          } else if (statusPayload.status === "failed") {
            stopProgress();
            setText("");
            setUploadedDocumentId(null);
            setStatus("failed");
            setProgress(0);
            setError(statusPayload.error || "PDF processing failed.");
          } else {
            polledProgress = Math.min(polledProgress + (polledProgress < 60 ? 8 : 4), 95);
            setProgress(polledProgress);
            if (polledProgress >= 65) {
              setStatus("preparing");
            } else {
              setStatus("processing");
            }
          }
        } catch (pollErr) {
          if (requestRef.current !== requestId) return;
          stopProgress();
          setText("");
          setUploadedDocumentId(null);
          setStatus("failed");
          setProgress(0);
          setError(pollErr instanceof Error ? pollErr.message : "Polling failed.");
        }
      }, 1500);

    } catch (caughtError) {
      if (requestRef.current !== requestId) return;
      setText("");
      setUploadedDocumentId(null);
      setStatus("failed");
      setProgress(0);
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not process this PDF.",
      );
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
    uploadedDocumentId,
  };
}
