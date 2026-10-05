"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type Summary = { unreadChats: number; totalChats: number };
type ChatState = {
  summary: Summary | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
};
const ChatsContext = createContext<ChatState>({
  summary: null,
  loading: true,
  error: null,
  refresh: () => {},
});

export function StudentChatsProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/api/student/chats/summary", {
        cache: "no-store",
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(15_000),
        ]),
      });
      if (!response.ok) throw new Error("Chat counts could not be loaded.");
      const data: Summary = await response.json();
      if (
        !Number.isSafeInteger(data.unreadChats) ||
        data.unreadChats < 0 ||
        !Number.isSafeInteger(data.totalChats) ||
        data.totalChats < data.unreadChats
      )
        throw new Error("Invalid chat counts");
      if (controller.signal.aborted) return;
      setSummary(data);
      setError(null);
    } catch {
      if (controller.signal.aborted) return;
      setSummary(null);
      setError("Chat counts could not be loaded. Try again.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = window.setInterval(onVisible, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      request.current?.abort();
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);
  return (
    <ChatsContext.Provider
      value={{
        summary,
        loading,
        error,
        refresh: () => {
          setLoading(true);
          void refresh();
        },
      }}
    >
      {children}
    </ChatsContext.Provider>
  );
}

export function useStudentChats() {
  return useContext(ChatsContext);
}

export function StudentChatsBadge() {
  const { summary } = useStudentChats();
  if (!summary?.unreadChats) return null;
  return (
    <span
      aria-label={`${summary.unreadChats} unread chats`}
      className="absolute -right-2 -top-1 min-w-4 rounded-full bg-red-500 px-1 text-center text-[9px] font-bold leading-4 text-white"
    >
      {summary.unreadChats > 99 ? "99+" : summary.unreadChats}
    </span>
  );
}
