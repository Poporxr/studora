"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Save,
  UserRound,
} from "lucide-react";

import { DefaultImage } from "./default-image";

const profileFields = [
  {
    id: "fullName",
    label: "Full name",
    defaultValue: "Dominic Okafor",
    placeholder: "Enter your full name",
    icon: UserRound,
  },
  {
    id: "email",
    label: "Email address",
    defaultValue: "dominic.okafor@student.edu.ng",
    placeholder: "Enter your email",
    type: "email",
    icon: Mail,
  },
  {
    id: "phone",
    label: "Phone number",
    defaultValue: "+234 801 234 5678",
    placeholder: "Enter your phone number",
    type: "tel",
    icon: Phone,
  },
  {
    id: "location",
    label: "Location",
    defaultValue: "Lagos, Nigeria",
    placeholder: "Enter your location",
    icon: MapPin,
  },
];

const academicFields = [
  {
    id: "department",
    label: "Department",
    defaultValue: "Computer Science",
    options: ["Computer Science", "Software Engineering", "Data Science"],
  },
  {
    id: "level",
    label: "Level",
    defaultValue: "200 Level",
    options: ["100 Level", "200 Level", "300 Level", "400 Level"],
  },
  {
    id: "studyMode",
    label: "Study mode",
    defaultValue: "Full-time",
    options: ["Full-time", "Part-time", "Remote"],
  },
];

function ProfileInput({
  id,
  label,
  defaultValue,
  placeholder,
  type = "text",
  icon: Icon,
}: {
  id: string;
  label: string;
  defaultValue: string;
  placeholder: string;
  type?: string;
  icon: typeof UserRound;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-[12px] font-semibold text-[var(--student-text)]">
        {label}
      </span>
      <span className="mt-2 flex items-center gap-3 rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 py-3 shadow-[var(--student-shadow)] transition focus-within:border-[var(--student-accent-border)]">
        <Icon className="h-4 w-4 shrink-0 text-[var(--student-text-soft)]" />
        <input
          id={id}
          name={id}
          type={type}
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--student-text)] outline-none placeholder:text-[var(--student-text-soft)]"
        />
      </span>
    </label>
  );
}

function ProfileSelect({
  id,
  label,
  defaultValue,
  options,
}: {
  id: string;
  label: string;
  defaultValue: string;
  options: string[];
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-[12px] font-semibold text-[var(--student-text)]">
        {label}
      </span>
      <select
        id={id}
        name={id}
        defaultValue={defaultValue}
        className="mt-2 h-[46px] w-full rounded-[16px] border border-[var(--student-border)] bg-[var(--student-surface)] px-3.5 text-[14px] font-medium text-[var(--student-text)] shadow-[var(--student-shadow)] outline-none transition focus:border-[var(--student-accent-border)]"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export function StudentProfileEditClient() {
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
            form="student-profile-edit-form"
            className="inline-flex h-[38px] items-center justify-center gap-2 rounded-full bg-[var(--student-accent)] px-4 text-[13px] font-semibold text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)] transition hover:bg-[var(--student-accent-strong)]"
          >
            <Save className="h-4 w-4" strokeWidth={2} />
            Save
          </button>
        </div>

        <div>
          <span className="inline-flex items-center rounded-[6px] border border-[var(--student-border)] bg-[var(--student-surface-alt)] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--student-text-muted)]">
            Account Details
          </span>
          <h1 className="mt-2.5 text-[28px] font-medium leading-none tracking-tight text-[var(--student-text)]">
            Edit Profile
          </h1>
          <p className="mt-1.5 max-w-[38rem] text-[14px] leading-[1.55] text-[var(--student-text-muted)]">
            Keep your student identity, academic details, and contact
            information current.
          </p>
        </div>
      </section>

      <form id="student-profile-edit-form" className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <DefaultImage
                  alt="Student profile image"
                  variant="avatar"
                  initials="D"
                  tone="violet"
                  className="h-[74px] w-[74px] rounded-full border border-[var(--student-border)]"
                />
                <button
                  type="button"
                  aria-label="Update profile photo"
                  className="absolute -bottom-1 -right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-accent)] shadow-[var(--student-shadow)]"
                >
                  <Camera className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>

              <div className="min-w-0">
                <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
                  Dominic Okafor
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-[var(--student-text-muted)]">
                  Changes here update how your name and profile appear across
                  the student portal.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5">
            <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
              Personal Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {profileFields.map((field) => (
                <ProfileInput key={field.id} {...field} />
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-5 shadow-[var(--student-shadow)] sm:px-5">
            <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
              Academic Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {academicFields.map((field) => (
                <ProfileSelect key={field.id} {...field} />
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-[24px] border border-[var(--student-accent-border)] bg-[linear-gradient(180deg,var(--student-accent-soft)_0%,var(--student-surface)_100%)] px-4 py-5 shadow-[var(--student-shadow)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--student-accent)] text-white">
              <GraduationCap className="h-5 w-5" strokeWidth={2} />
            </span>
            <h2 className="mt-4 text-[17px] font-semibold tracking-tight text-[var(--student-text)]">
              Profile completeness
            </h2>
            <div className="mt-4 h-2 rounded-full bg-[var(--student-surface-alt)]">
              <div className="h-full w-[82%] rounded-full bg-[var(--student-accent)]" />
            </div>
            <p className="mt-2 text-[13px] leading-6 text-[var(--student-text-muted)]">
              82% complete. Add a profile photo and verify your phone number to
              finish setup.
            </p>
          </section>

          <section className="rounded-[24px] border border-[var(--student-border)] bg-[var(--student-surface)] px-4 py-4 shadow-[var(--student-shadow)]">
            <h2 className="text-[15px] font-semibold text-[var(--student-text)]">
              Visible on profile
            </h2>
            <div className="mt-3 space-y-3">
              {["Name", "Department", "Level"].map((item) => (
                <div key={item} className="flex items-center justify-between gap-3">
                  <span className="text-[13px] text-[var(--student-text-muted)]">
                    {item}
                  </span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
