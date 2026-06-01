"use client";

import {
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

type ToastVariant = "success" | "error" | "info";

type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
};

type ToastRecord = ToastInput & {
  id: string;
  variant: ToastVariant;
  duration: number;
};

type ToastContextValue = {
  showToast: (input: ToastInput) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    iconBox: string;
    iconColor: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    iconBox:
      "bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-300",
  },
  error: {
    icon: TriangleAlert,
    iconBox:
      "bg-rose-500/10",
    iconColor: "text-rose-600 dark:text-rose-300",
  },
  info: {
    icon: Info,
    iconBox:
      "bg-sky-500/10",
    iconColor: "text-indigo-600 dark:text-indigo-300",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismissToast = useCallback((id: string) => {
    const timeout = timeoutsRef.current.get(id);

    if (timeout) {
      clearTimeout(timeout);
      timeoutsRef.current.delete(id);
    }

    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      title,
      description,
      variant = "info",
      duration = 3600,
    }: ToastInput) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      setToasts((current) => [
        ...current,
        {
          id,
          title,
          description,
          variant,
          duration,
        },
      ]);

      const timeout = setTimeout(() => {
        dismissToast(id);
      }, duration);

      timeoutsRef.current.set(id, timeout);
    },
    [dismissToast],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-atomic="true"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-4 z-[140] flex flex-col gap-2 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[min(320px,calc(100vw-2.5rem))]"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.variant];
          const Icon = style.icon;

          return (
            <div
              key={toast.id}
              className="pointer-events-auto relative overflow-hidden rounded-2xl border border-[var(--student-border)] bg-[color:var(--student-shell-strong)] px-3 py-2.5 shadow-[0_12px_28px_rgba(15,23,42,0.14)] backdrop-blur-xl transition duration-200 animate-[toast-in_180ms_ease-out]"
              role="status"
            >
              <div className="flex items-start gap-2.5 pr-7">
                <span
                  className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.iconBox}`}
                >
                  <Icon className={`h-3.5 w-3.5 ${style.iconColor}`} strokeWidth={2.4} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold leading-5 text-[var(--student-text)]">
                    {toast.title}
                  </p>
                  {toast.description ? (
                    <p className="text-[11.5px] leading-4 text-[var(--student-text-muted)]">
                      {toast.description}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
                className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--student-text-soft)] transition hover:bg-black/5 hover:text-[var(--student-text)] dark:hover:bg-white/8"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within a ToastProvider.");
  }

  return context;
}
