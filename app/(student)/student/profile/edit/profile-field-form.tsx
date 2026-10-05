"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updatePersonalProfile } from "./actions";
import {
  personalProfileSchema,
  type PersonalProfileValues,
  type SettingsActionState,
} from "../../settings/edit/schema";

export function ProfileFieldForm({
  field,
  label,
  description,
  initialValue,
}: {
  field: keyof PersonalProfileValues;
  label: string;
  description: string;
  initialValue: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [savedValue, setSavedValue] = useState(initialValue);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SettingsActionState>({
    status: "idle",
    message: "",
  });
  const error =
    state.status === "error"
      ? (state.fieldErrors?.[field] ?? state.message)
      : undefined;
  const dirty = value.trim() !== savedValue;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !dirty) return;
    const parsed = personalProfileSchema.shape[field].safeParse(value);
    if (!parsed.success) {
      setState({ status: "error", message: parsed.error.issues[0].message });
      return;
    }
    setPending(true);
    setState({ status: "idle", message: "" });
    try {
      const form = new FormData();
      form.set("payload", JSON.stringify({ [field]: parsed.data }));
      const result = await updatePersonalProfile(
        { status: "idle", message: "" },
        form,
      );
      setState(result);
      if (result.status === "success" || result.status === "idle") {
        setValue(parsed.data);
        setSavedValue(parsed.data);
        router.refresh();
      }
    } catch {
      setState({
        status: "error",
        message:
          "Could not save. Your changes are still here; check your connection and try again.",
      });
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "mt-3 w-full rounded-xl border border-[var(--student-border)] bg-[var(--student-app-bg)] px-3 py-3 text-base outline-none focus:border-[var(--student-accent)] disabled:opacity-60";
  function change(next: string) {
    setValue(next);
    setState({ status: "idle", message: "" });
  }
  return (
    <form
      onSubmit={save}
      aria-busy={pending}
      className="rounded-2xl border border-[var(--student-border)] bg-[var(--student-surface)] p-4 sm:p-5"
    >
      <label htmlFor={field} className="font-bold">
        {label}
      </label>
      <p
        id={`${field}-hint`}
        className="mt-1 text-sm text-[var(--student-text-muted)]"
      >
        {description}
      </p>
      {field === "bio" ? (
        <textarea
          id={field}
          name={field}
          value={value}
          onChange={(event) => change(event.target.value)}
          disabled={pending}
          maxLength={300}
          rows={3}
          aria-invalid={!!error}
          aria-describedby={`${field}-hint ${field}-status`}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          id={field}
          name={field}
          value={value}
          onChange={(event) => change(event.target.value)}
          disabled={pending}
          required={field !== "username"}
          maxLength={field === "username" ? 40 : 80}
          autoComplete={
            field === "firstName"
              ? "given-name"
              : field === "lastName"
                ? "family-name"
                : "username"
          }
          autoCapitalize={field === "username" ? "none" : "words"}
          spellCheck={field !== "username"}
          aria-invalid={!!error}
          aria-describedby={`${field}-hint ${field}-status`}
          className={inputClass}
        />
      )}
      <p
        id={`${field}-status`}
        role={error ? "alert" : "status"}
        className={`mt-2 text-sm ${error ? "text-red-600 dark:text-red-400" : "text-[var(--student-text-muted)]"}`}
      >
        {pending
          ? `Saving ${label.toLowerCase()}…`
          : (error ??
            (state.status === "success"
              ? `${label} saved.`
              : dirty
                ? "Unsaved changes"
                : state.message))}
        {field === "bio" && (
          <span className="float-right text-xs">{value.length}/300</span>
        )}
      </p>
      <div className="mt-4 flex justify-end gap-2">
        {dirty && (
          <button
            type="button"
            disabled={pending}
            onClick={() => change(savedValue)}
            className="rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={!dirty || pending}
          className="min-h-10 rounded-full bg-[var(--student-text)] px-4 py-2 text-sm font-semibold text-[var(--student-surface)] disabled:opacity-40"
        >
          {pending ? "Saving…" : `Save ${label.toLowerCase()}`}
        </button>
      </div>
    </form>
  );
}
