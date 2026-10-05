"use client";

import { memo, useMemo } from "react";
import { Streamdown } from "streamdown";
import { code } from "@streamdown/code";
import { createMathPlugin } from "@streamdown/math";
import { normalizeSageMarkdown } from "@/lib/sage-markdown";
import "./student-sage-code.css";

const plugins = { code, math: createMathPlugin({ singleDollarTextMath: true }) };
const controls = { code: { copy: true, download: false }, table: false };

export const StudentSageChatMarkdown = memo(function StudentSageChatMarkdown({ text, streaming = false }: { text: string; streaming?: boolean }) {
  const content = useMemo(() => normalizeSageMarkdown(text), [text]);
  return <Streamdown
    className="sage-markdown min-w-0 max-w-full text-[16px] leading-7 text-[var(--student-text)]"
    plugins={plugins}
    mode="streaming"
    isAnimating={streaming}
    parseIncompleteMarkdown={streaming}
    controls={controls}
    codeBlockMaxHeight={480}
    skipHtml
  >{content}</Streamdown>;
});
