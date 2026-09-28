"use client";

import { memo, useDeferredValue, useMemo } from "react";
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
    <h1 className="mb-3 mt-4 text-[18px] font-black leading-tight text-slate-950 dark:text-slate-50">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2.5 mt-4 text-[18px] font-black leading-tight text-slate-950 dark:text-slate-50">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-4 text-[16px] font-extrabold leading-snug text-slate-950 dark:text-slate-100">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-2 text-[14px] font-medium leading-6 text-slate-800 dark:text-slate-200">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-black text-slate-950 dark:text-slate-50">
      {children}
    </strong>
  ),
  ul: ({ children }) => (
    <ul className="my-2 space-y-1 pl-5 marker:text-violet-500 dark:marker:text-violet-300">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 marker:font-black marker:text-slate-400 dark:marker:text-slate-500">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="pl-1 text-[14px] font-medium leading-6 text-slate-800 marker:text-violet-500 dark:text-slate-200 dark:marker:text-violet-300 [&>p]:my-0">
      {children}
    </li>
  ),
  table: ({ children }) => (
    <div className="-mx-1 my-5 overflow-x-auto rounded-[16px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(15,23,42,0.06)] [-ms-overflow-style:none] [scrollbar-width:none] dark:border-white/[0.08] dark:bg-white/[0.04] dark:shadow-none sm:mx-0 [&::-webkit-scrollbar]:hidden">
      <table className="min-w-[620px] border-collapse text-left text-[13px] sm:min-w-full">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-slate-100/90 text-slate-950 dark:bg-white/[0.07] dark:text-slate-100">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="border-b border-r border-slate-200 px-3.5 py-3 font-black last:border-r-0 dark:border-white/[0.08]">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-r border-slate-200 px-3.5 py-3 align-top leading-6 text-slate-700 last:border-r-0 dark:border-white/[0.08] dark:text-slate-300">
      {children}
    </td>
  ),
  code: ({ children }) => (
    <code className="rounded-[7px] border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] font-semibold text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.07] dark:text-slate-100">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-5 overflow-x-auto rounded-[16px] border border-slate-200 bg-slate-100/90 p-4 text-[13px] leading-6 text-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.06)] dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-100 dark:shadow-none">
      {children}
    </pre>
  ),
};

export const StudentSageChatMarkdown = memo(function StudentSageChatMarkdown({
  streaming = false,
  text,
}: {
  streaming?: boolean;
  text: string;
}) {
  const deferredText = useDeferredValue(text);
  const renderedText = streaming ? deferredText : text;
  const content = useMemo(() => normalizeMarkdown(renderedText), [renderedText]);

  return (
    <div
      className="sage-markdown max-w-none text-[14px] leading-6 text-slate-800 dark:text-slate-200"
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
