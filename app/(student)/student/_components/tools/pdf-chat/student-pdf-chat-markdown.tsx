"use client";

import { memo, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import type { Components } from "react-markdown";

function normalizeMarkdown(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<p>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

const remarkPlugins = [remarkGfm, remarkMath];
const rehypePlugins = [rehypeSanitize, rehypeKatex];

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-2 mt-4 text-[18px] font-black leading-tight text-slate-950 dark:text-slate-100">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-4 text-[16px] font-black leading-tight text-slate-950 dark:text-slate-100">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1.5 mt-3 text-[14px] font-black leading-tight text-slate-950 dark:text-slate-100">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-1.5 text-[13.5px] leading-7 text-slate-800 dark:text-slate-200">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-black text-slate-950 dark:text-slate-100">
      {children}
    </strong>
  ),
  ul: ({ children }) => (
    <ul className="my-2 space-y-1.5 pl-4">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 space-y-1.5 pl-4">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="list-disc text-[13.5px] leading-6 text-slate-800 marker:text-sky-500 dark:text-slate-200 dark:marker:text-sky-300">
      {children}
    </li>
  ),
  table: ({ children }) => (
    <div className="-mx-1 my-3 overflow-x-auto rounded-[14px] border border-slate-200 bg-white [-ms-overflow-style:none] [scrollbar-width:none] dark:border-white/[0.08] dark:bg-white/[0.035] sm:mx-0 [&::-webkit-scrollbar]:hidden">
      <table className="min-w-[620px] border-collapse text-left text-[12px] sm:min-w-full sm:text-[12.5px]">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-slate-100 text-slate-950 dark:bg-white/[0.06] dark:text-slate-100">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="border-b border-r border-slate-200 px-3 py-2 font-black last:border-r-0 dark:border-white/[0.08]">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-r border-slate-200 px-3 py-2 align-top text-slate-600 last:border-r-0 dark:border-white/[0.08] dark:text-slate-300">
      {children}
    </td>
  ),
  code: ({ children }) => (
    <code className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.92em] text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-100">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-[14px] border border-slate-200 bg-slate-100 p-3 text-[12px] leading-6 text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-slate-100">
      {children}
    </pre>
  ),
};

export const StudentPdfChatMarkdown = memo(function StudentPdfChatMarkdown({
  streaming = false,
  text,
}: {
  streaming?: boolean;
  text: string;
}) {
  const content = useMemo(() => normalizeMarkdown(text), [text]);

  return (
    <div
      className="pdf-chat-markdown text-[13.5px] leading-7 text-slate-800 dark:text-slate-200"
      data-streaming={streaming ? "true" : undefined}
    >
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
