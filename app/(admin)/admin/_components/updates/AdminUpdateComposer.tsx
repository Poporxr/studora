"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  CalendarClock,
  Check,
  Mail,
  Megaphone,
  MessageSquareText,
  Plus,
  Send,
  Smartphone,
  Users,
  X,
} from "lucide-react";

type ComposerOption = {
  label: string;
  value: string;
};

export type AdminUpdateComposerOptions = {
  audiences: ComposerOption[];
  channels: ComposerOption[];
  departments: ComposerOption[];
  faculties: ComposerOption[];
  levels: ComposerOption[];
  messageTypes: ComposerOption[];
  students: ComposerOption[];
  universities: ComposerOption[];
  waitlistCount: number | null;
};

type AdminUpdateComposerProps = {
  action: (formData: FormData) => Promise<{ message: string; id: string }>;
  initialOpen?: boolean;
  options: AdminUpdateComposerOptions;
};

function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1.5 block text-[11.5px] font-medium text-slate-300">
      {children}
      {required ? <span className="ml-1 text-rose-400">*</span> : null}
    </label>
  );
}

function SelectField({
  disabled,
  label,
  name,
  options,
  required,
  value,
  onChange,
}: {
  disabled?: boolean;
  label: string;
  name: string;
  options: ComposerOption[];
  required?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      <select
        disabled={disabled}
        name={name}
        required={required}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        className="h-10 w-full rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-100 outline-none transition focus:border-indigo-500/45 disabled:cursor-not-allowed disabled:text-slate-600"
      >
        {!required ? <option value="">Not selected</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function AudienceTargetFields({
  audience,
  options,
}: {
  audience: string;
  options: AdminUpdateComposerOptions;
}) {
  if (audience === "UNIVERSITY") {
    return (
      <SelectField
        label="University"
        name="universityId"
        options={options.universities}
        required
      />
    );
  }

  if (audience === "FACULTY") {
    return (
      <SelectField
        label="Faculty"
        name="facultyId"
        options={options.faculties}
        required
      />
    );
  }

  if (audience === "DEPARTMENT") {
    return (
      <SelectField
        label="Department"
        name="departmentId"
        options={options.departments}
        required
      />
    );
  }

  if (audience === "LEVEL") {
    return (
      <SelectField
        label="Level"
        name="levelId"
        options={options.levels}
        required
      />
    );
  }

  if (audience === "SPECIFIC_STUDENTS") {
    return (
      <div className="sm:col-span-2">
        <FieldLabel required>Specific students</FieldLabel>
        <select
          multiple
          name="selectedStudentIds"
          required
          className="min-h-[112px] w-full rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 py-2 text-[12px] font-medium text-slate-100 outline-none transition focus:border-indigo-500/45"
        >
          {options.students.map((student) => (
            <option key={student.value} value={student.value}>
              {student.label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[10.5px] text-slate-500">
          Hold Ctrl or Shift to choose multiple students.
        </p>
      </div>
    );
  }

  if (audience === "WAITLIST") {
    return (
      <div className="rounded-[12px] border border-amber-500/18 bg-amber-500/10 px-3 py-2 text-[11.5px] leading-5 text-amber-100 sm:col-span-2">
        Waitlist targeting uses email delivery and currently estimates{" "}
        {options.waitlistCount === null
          ? "unavailable recipients — the waitlist query failed. Try again before sending."
          : `${options.waitlistCount.toLocaleString()} opted-in waitlist signups.`}
      </div>
    );
  }

  return null;
}

export function AdminUpdateComposer({
  action,
  initialOpen = false,
  options,
}: AdminUpdateComposerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState("");
  const [preview, setPreview] = useState(false);
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [audience, setAudience] = useState("ALL_STUDENTS");
  const [channel, setChannel] = useState("IN_APP");
  const [intent, setIntent] = useState<"draft" | "queue" | "schedule">("queue");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function closeModal() {
    if (isPending) return;
    setOpen(false);
    setError(null);
  }

  function submitWithIntent(nextIntent: "draft" | "queue" | "schedule") {
    const form = formRef.current;

    if (!form) return;

    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    formData.set("submitIntent", nextIntent);
    const localSchedule = formData.get("scheduledFor");
    if (typeof localSchedule === "string" && localSchedule) {
      const date = new Date(localSchedule);
      if (!Number.isNaN(date.getTime())) formData.set("scheduledFor", date.toISOString());
    }

    startTransition(async () => {
      setError(null);
      setNotice(null);

      try {
        const result = await action(formData);

        setNotice(result.message);
        form.reset();
        setBody("");
        setPreview(false);
        setAudience("ALL_STUDENTS");
        setChannel("IN_APP");
        setIntent("queue");
        setOpen(false);
        router.push(`/admin/updates/${result.id}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create update.");
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        {notice ? (
          <span className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-emerald-500/18 bg-emerald-500/10 px-3 text-[12px] font-medium text-emerald-200">
            <Check size={14} />
            {notice}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white shadow-[0_12px_24px_rgba(79,70,229,0.16)] transition hover:from-indigo-400 hover:to-indigo-600"
        >
          <Plus size={14} />
          Create update
        </button>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/82 px-4 py-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-update-composer-title"
        >
          <button
            type="button"
            aria-label="Close update composer"
            className="absolute inset-0 cursor-default"
            onClick={closeModal}
          />

          <div className="relative flex max-h-[calc(100vh-1.5rem)] w-full max-w-[820px] flex-col overflow-hidden rounded-[16px] border border-violet-500/45 bg-[linear-gradient(180deg,#10172b_0%,#080d1d_100%)] shadow-[0_24px_70px_rgba(0,0,0,0.52)]">
            <div className="flex items-start justify-between gap-4 border-b border-[#1a2238] px-5 py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-violet-500/35 bg-violet-500/10 text-violet-300">
                  <Megaphone className="h-5 w-5" strokeWidth={2} />
                </div>
                <div>
                  <h2
                    id="admin-update-composer-title"
                    className="text-[19px] font-semibold tracking-[-0.04em] text-slate-50"
                  >
                    Create admin update
                  </h2>
                  <p className="mt-1 text-[12px] leading-5 text-slate-400">
                    Compose one targeted message and choose whether it becomes a draft,
                    queued delivery, or scheduled update.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#25314d] text-slate-400 transition hover:text-slate-100"
                aria-label="Close update composer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              ref={formRef}
              className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-4"
              onSubmit={(event) => {
                event.preventDefault();
                submitWithIntent(intent);
              }}
            >
              <input name="submitIntent" type="hidden" value={intent} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <FieldLabel required>Title</FieldLabel>
                  <input
                    name="title"
                    required
                    maxLength={140}
                    placeholder="Maintenance window tonight"
                    className="h-10 w-full rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500/45"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <FieldLabel required>Message · Markdown</FieldLabel>
                    <button type="button" onClick={() => setPreview(!preview)} className="text-xs text-indigo-300">{preview ? "Write" : "Preview email body"}</button>
                  </div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {[["Bold", "**", "**"], ["Italic", "_", "_"], ["Heading", "\n## ", ""], ["List", "\n- ", ""], ["Link", "[", "](https://example.com)"]].map(([label, before, after]) => <button key={label} type="button" className="rounded-full border border-[#25314d] px-3 py-1 text-xs text-slate-300" onClick={() => {
                      const input = bodyRef.current;
                      const start = input?.selectionStart ?? body.length;
                      const end = input?.selectionEnd ?? start;
                      const selected = body.slice(start, end) || "text";
                      const next = body.slice(0, start) + before + selected + after + body.slice(end);
                      if (next.length > 5000) return;
                      setBody(next); setPreview(false);
                      requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(start + before.length, start + before.length + selected.length); });
                    }}>{label}</button>)}
                  </div>
                  <textarea
                    ref={bodyRef}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    name="body"
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={8}
                    placeholder="Tell students exactly what changed and what they should do next."
                    className="w-full resize-none rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 py-2.5 text-[12px] font-medium leading-5 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500/45"
                  />
                  <p className="mt-1 text-right text-[11px] text-slate-500">{body.length}/5,000 · Markdown formatting is applied to emails</p>
                  {preview && <div className="mt-3 rounded-xl border border-[#25314d] bg-[#0b1120] p-4 text-sm leading-7 text-slate-200 [&_h1]:text-xl [&_h2]:text-lg [&_h2]:font-semibold [&_p]:my-3 [&_a]:text-indigo-300 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-auto [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_img]:max-w-full">
                    <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{body || "Your email preview will appear here."}</ReactMarkdown>
                  </div>}
                </div>

                <SelectField
                  label="Message type"
                  name="type"
                  options={options.messageTypes}
                  required
                />
                <SelectField
                  label="Delivery channel"
                  name="channel"
                  options={options.channels}
                  required
                  value={channel}
                  onChange={setChannel}
                />
                <SelectField
                  label="Audience"
                  name="audience"
                  options={options.audiences}
                  required
                  value={audience}
                  onChange={(value) => {
                    setAudience(value);

                    if (
                      value === "WAITLIST" &&
                      (channel === "IN_APP" || channel === "PUSH")
                    ) {
                      setChannel("EMAIL");
                    }
                  }}
                />
                <div>
                  <FieldLabel>Action URL</FieldLabel>
                  <input
                    name="actionUrl"
                    placeholder="/student/resources"
                    className="h-10 w-full rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500/45"
                  />
                </div>

                <AudienceTargetFields audience={audience} options={options} />

                <div
                  className={
                    intent === "schedule" ? "sm:col-span-1" : "hidden"
                  }
                >
                  <FieldLabel required={intent === "schedule"}>
                    Scheduled delivery
                  </FieldLabel>
                  <input
                    name="scheduledFor"
                    required={intent === "schedule"}
                    type="datetime-local"
                    className="h-10 w-full rounded-[10px] border border-[#25314d] bg-[#0b1120] px-3 text-[12px] font-medium text-slate-100 outline-none transition focus:border-indigo-500/45"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500">Uses your device timezone. QStash schedules delivery; if unavailable, the daily cron is the fallback.</p>
                </div>
              </div>

              <div className="mt-4 grid gap-2 rounded-[12px] border border-[#1a2238] bg-[#0b1120]/70 p-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setIntent("draft")}
                  className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[12px] font-medium transition ${
                    intent === "draft"
                      ? "border-amber-500/25 bg-amber-500/10 text-amber-100"
                      : "border-[#25314d] text-slate-300 hover:border-indigo-500/25"
                  }`}
                >
                  <MessageSquareText className="h-4 w-4" />
                  Draft
                </button>
                <button
                  type="button"
                  onClick={() => setIntent("queue")}
                  className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[12px] font-medium transition ${
                    intent === "queue"
                      ? "border-sky-500/25 bg-sky-500/10 text-sky-100"
                      : "border-[#25314d] text-slate-300 hover:border-indigo-500/25"
                  }`}
                >
                  <Send className="h-4 w-4" />
                  Send now
                </button>
                <button
                  type="button"
                  onClick={() => setIntent("schedule")}
                  className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[12px] font-medium transition ${
                    intent === "schedule"
                      ? "border-violet-500/25 bg-violet-500/10 text-violet-100"
                      : "border-[#25314d] text-slate-300 hover:border-indigo-500/25"
                  }`}
                >
                  <CalendarClock className="h-4 w-4" />
                  Schedule
                </button>
              </div>

              {error ? (
                <p className="mt-3 rounded-[10px] border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
                  {error}
                </p>
              ) : null}
            </form>

            <div className="flex flex-col gap-2 border-t border-[#1a2238] bg-[#0b1120]/72 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 text-[11.5px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Targeted
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquareText className="h-3.5 w-3.5" />
                  In-app
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5" />
                  Push
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center rounded-[11px] border border-[#25314d] bg-[#0b1120] px-4 text-[13px] font-medium text-slate-200 transition hover:border-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => submitWithIntent(intent)}
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[11px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500 to-indigo-700 px-4 text-[13px] font-medium text-white transition hover:from-indigo-400 hover:to-indigo-600 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isPending ? "Saving..." : intent === "queue" ? "Send now" : intent === "schedule" ? "Schedule update" : "Save draft"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
