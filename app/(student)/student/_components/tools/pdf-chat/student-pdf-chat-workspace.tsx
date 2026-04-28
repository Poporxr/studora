"use client";

import { useState } from "react";
import { useStudentMobileNavVisibility } from "../../use-student-mobile-nav-visibility";
import { MAX_USAGE } from "./student-pdf-chat-constants";
import { PdfChatHero } from "./student-pdf-chat-hero";
import { ChatSessionView } from "./student-pdf-chat-session-view";
import { StartChatSection } from "./student-pdf-chat-start-section";
import { PdfUploadSection } from "./student-pdf-chat-upload-section";
import type { ChatMessage } from "./student-pdf-chat-types";

export function StudentPdfChatWorkspace({
  onStandaloneChange,
}: {
  onStandaloneChange?: (active: boolean) => void;
}) {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usage, setUsage] = useState(2);
  const [chatStarted, setChatStarted] = useState(false);

  const canStart = Boolean(pdfFile);
  useStudentMobileNavVisibility(chatStarted, onStandaloneChange, chatStarted);

  const handleFile = (file: File) => {
    if (file.type === "application/pdf") {
      setPdfFile(file);
    }
  };

  const handleSend = async (text?: string) => {
    const nextQuestion = (text ?? question).trim();
    if (!nextQuestion || usage >= MAX_USAGE) return;

    setMessages((current) => [...current, { role: "user", text: nextQuestion }]);
    setQuestion("");
    setIsSending(true);

    await new Promise((resolve) => setTimeout(resolve, 900));

    setMessages((current) => [
      ...current,
      {
        role: "ai",
        text: `Based on your PDF, here is what I found about "${nextQuestion}": the document explains the core idea, gives supporting details, and can be broken into exam-ready points for revision.`,
      },
    ]);
    setUsage((current) => current + 1);
    setIsSending(false);
  };

  if (chatStarted) {
    return (
      <ChatSessionView
        question={question}
        messages={messages}
        isSending={isSending}
        usage={usage}
        onQuestionChange={setQuestion}
        onSend={handleSend}
        onBack={() => setChatStarted(false)}
        onClearChat={() => {
          setMessages([]);
          setQuestion("");
        }}
      />
    );
  }

  return (
    <>
      <PdfChatHero usage={usage} />
      <PdfUploadSection
        pdfFile={pdfFile}
        isDragging={isDragging}
        onDragChange={setIsDragging}
        onFileSelect={handleFile}
        onFileClear={() => setPdfFile(null)}
      />
      <StartChatSection
        canStart={canStart}
        onStart={() => {
          if (!canStart) return;
          setChatStarted(true);
        }}
      />
    </>
  );
}
