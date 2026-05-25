"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Save,
  ShieldCheck,
} from "lucide-react";

const passwordRules = [
  "At least 8 characters",
  "Use uppercase and lowercase letters",
  "Include a number or symbol",
];

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  placeholder: string;
}) {
  const VisibilityIcon = visible ? EyeOff : Eye;

  return (
    <label htmlFor={id} className="block">
      <span className="text-[12px] font-semibold text-[var(--student-text)]">
        {label}
      </span>
      <span className="mt-2 flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)]">
        <LockKeyhole className="h-4 w-4 shrink-0 text-[var(--student-text-soft)]" />
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          aria-label={visible ? "Hide password" : "Show password"}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)] hover:text-[var(--student-accent)]"
        >
          <VisibilityIcon className="h-4 w-4" strokeWidth={2} />
        </button>
      </span>
    </label>
  );
}

export function StudentProfileSecurityClient() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visibleField, setVisibleField] = useState<string | null>(null);

  const strength = useMemo(() => {
    let score = 0;

    if (newPassword.length >= 8) score += 1;
    if (/[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword)) score += 1;
    if (/[0-9!@#$%^&*(),.?":{}|<>]/.test(newPassword)) score += 1;

    return score;
  }, [newPassword]);

  const strengthLabel = ["Weak", "Fair", "Good", "Strong"][strength] ?? "Weak";
  const passwordsMatch =
    confirmPassword.length === 0 || newPassword === confirmPassword;

  const toggleVisible = (field: string) => {
    setVisibleField((current) => (current === field ? null : field));
  };

  return (
    <div className="space-y-5 pb-8">
      <section className="space-y-5 pt-1">
        <div className="flex items-center justify-between">
          <Link
            href="/student/settings"
            aria-label="Back to profile"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:bg-[var(--student-surface-alt)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </Link>

          <button
            type="submit"
            form="student-password-form"
            className="inline-flex h-[38px] items-center justify-center gap-2 rounded-full bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
          >
            <Save className="h-4 w-4" strokeWidth={2} />
            Update
          </button>
        </div>

        <div>
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Account Security
          </span>
          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            Change Password
          </h1>
          <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
            Update your password regularly to keep your clipped resources and
            study history protected.
          </p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <form
          id="student-password-form"
          className="space-y-5 rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--student-accent-soft)] text-[var(--student-accent)] ring-1 ring-[var(--student-accent-border)]">
              <KeyRound className="h-5 w-5" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
                Password settings
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
                Choose a password that is hard to guess and different from
                passwords you use elsewhere.
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <PasswordField
              id="currentPassword"
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              visible={visibleField === "currentPassword"}
              onToggleVisible={() => toggleVisible("currentPassword")}
              placeholder="Enter current password"
            />
            <PasswordField
              id="newPassword"
              label="New password"
              value={newPassword}
              onChange={setNewPassword}
              visible={visibleField === "newPassword"}
              onToggleVisible={() => toggleVisible("newPassword")}
              placeholder="Enter new password"
            />
            <PasswordField
              id="confirmPassword"
              label="Confirm new password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              visible={visibleField === "confirmPassword"}
              onToggleVisible={() => toggleVisible("confirmPassword")}
              placeholder="Re-enter new password"
            />
          </div>

          {!passwordsMatch ? (
            <p className="rounded-[14px] border border-red-500/20 bg-red-500/10 px-3 py-2 text-[12px] font-medium text-red-600">
              New password and confirmation do not match.
            </p>
          ) : null}

          <div className="rounded-[18px] border border-[var(--student-border)] bg-[var(--student-surface-muted)] px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-[var(--student-text)]">
                Password strength
              </p>
              <p className="text-[12px] font-semibold text-[var(--student-accent)]">
                {strengthLabel}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className={`h-2 rounded-full ${
                    index < strength
                      ? "bg-[var(--student-accent)]"
                      : "bg-[var(--student-border)]"
                  }`}
                />
              ))}
            </div>
          </div>
        </form>

        <aside className="space-y-4">
          <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,var(--student-surface)_100%)] px-4 py-5 shadow-[var(--student-shadow)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <ShieldCheck className="h-5 w-5" strokeWidth={2} />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-[var(--student-text)]">
              Security checklist
            </h2>
            <div className="mt-4 space-y-3">
              {passwordRules.map((rule, index) => (
                <div key={rule} className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      index < strength
                        ? "bg-emerald-500/10 text-emerald-600"
                        : "bg-[var(--student-surface-alt)] text-[var(--student-text-soft)]"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </span>
                  <span className="text-[13px] leading-5 text-[var(--student-text-muted)]">
                    {rule}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              Recent activity
            </h2>
            <div className="mt-3 space-y-3 text-[13px] text-[var(--student-text-muted)]">
              <div className="flex items-center justify-between gap-3">
                <span>Password updated</span>
                <span>42 days ago</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Last sign in</span>
                <span>Today</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
