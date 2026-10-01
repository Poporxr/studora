"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const DocumentViewer = dynamic(() => import("./student-document-viewer").then(m => m.StudentDocumentViewer), { ssr: false });

export function StudentDocumentProvider() {
  const [resourceId, setResourceId] = useState<string | null>(null);
  const pushed = useRef(false);

  useEffect(() => {
    const sync = () => setResourceId(new URL(window.location.href).searchParams.get("document"));
    const open = (id: string) => {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("document")) {
        url.searchParams.set("document", id);
        window.history.pushState(null, "", url);
        pushed.current = true;
      } else {
        url.searchParams.set("document", id);
        window.history.replaceState(null, "", url);
      }
      setResourceId(id);
    };
    const handleOpen = (event: Event) => open((event as CustomEvent<string>).detail);
    const handleClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      const id = url.searchParams.get("document");
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      open(id);
    };
    sync();
    document.addEventListener("click", handleClick, true);
    window.addEventListener("studora:open-document", handleOpen);
    window.addEventListener("popstate", sync);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("studora:open-document", handleOpen);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const close = () => {
    setResourceId(null);
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.searchParams.delete("document");
      window.history.replaceState(null, "", url);
    }
  };

  return resourceId ? <DocumentViewer key={resourceId} resourceId={resourceId} onClose={close} /> : null;
}
