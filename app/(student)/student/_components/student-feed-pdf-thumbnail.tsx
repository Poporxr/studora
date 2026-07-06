"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page as PdfPage, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "react-pdf/node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export function FeedPdfThumbnail({ fileUrl }: { fileUrl: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (hasFailed) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 [&_.react-pdf__Page]:!h-full [&_.react-pdf__Page]:!w-full [&_canvas]:!h-full [&_canvas]:!w-full [&_canvas]:object-cover ${
        hasLoaded ? "opacity-100" : "opacity-0"
      } transition-opacity duration-200`}
    >
      {isNearViewport ? (
        <Document
          file={fileUrl}
          loading={null}
          error={null}
          onLoadError={() => setHasFailed(true)}
        >
          <PdfPage
            pageNumber={1}
            width={112}
            renderAnnotationLayer={false}
            renderTextLayer={false}
            loading={null}
            onRenderSuccess={() => setHasLoaded(true)}
            onLoadError={() => setHasFailed(true)}
            onRenderError={() => setHasFailed(true)}
          />
        </Document>
      ) : null}
    </div>
  );
}
