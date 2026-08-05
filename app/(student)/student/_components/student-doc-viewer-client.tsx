"use client";

import DocViewer, { DocViewerRenderers, type IDocument } from "@cyntler/react-doc-viewer";

export function StudentDocViewerClient({ document }: { document: IDocument }) {
  return (
    <DocViewer
      className="h-full min-h-0"
      config={{
        header: {
          disableHeader: true,
        },
        noRenderer: {
          overrideComponent: () => (
            <div className="flex h-full min-h-[280px] items-center justify-center px-6 text-center">
              <div>
                <p className="text-[13px] font-black text-slate-900 dark:text-white">
                  Preview unavailable
                </p>
                <p className="mt-1.5 max-w-sm text-[12px] font-semibold leading-5 text-slate-500 dark:text-slate-500">
                  This file type may need to be opened directly.
                </p>
              </div>
            </div>
          ),
        },
      }}
      documents={[document]}
      pluginRenderers={DocViewerRenderers}
      style={{ height: "100%" }}
    />
  );
}
