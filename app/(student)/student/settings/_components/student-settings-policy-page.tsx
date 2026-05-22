import Link from "next/link";
import { ArrowLeft, Check, Clock, FileText, ShieldCheck } from "lucide-react";

type StudentSettingsPolicySection = {
  title: string;
  body: readonly string[];
};

export type StudentSettingsPolicyPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  updatedLabel: string;
  highlights: readonly string[];
  sections: readonly StudentSettingsPolicySection[];
};

export function StudentSettingsPolicyPage({
  eyebrow,
  title,
  description,
  updatedLabel,
  highlights,
  sections,
}: StudentSettingsPolicyPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-3 pb-16 pt-7 font-sans sm:px-5">
      {/* Breadcrumb */}
      <Link
        href="/student/settings"
        className="mb-10 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400 transition-colors hover:text-neutral-700 dark:text-neutral-500 dark:hover:text-neutral-200"
      >
        <ArrowLeft className="h-3 w-3" strokeWidth={2.5} />
        Settings
      </Link>

      {/* Hero */}
      <div className="mb-10 border-t border-neutral-200 pt-8 dark:border-white/10">
        <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400 dark:text-neutral-500">
          {eyebrow}
        </p>

        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="max-w-[14ch] font-serif text-[clamp(36px,7vw,56px)] font-normal leading-[1.06] tracking-[-0.025em] text-neutral-900 dark:text-neutral-50">
            {title}
          </h1>
          <p className="max-w-[46ch] text-[14px] leading-[1.8] text-neutral-500 dark:text-neutral-400 lg:text-right">
            {description}
          </p>
        </div>

        {/* Meta bar */}
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-neutral-200 bg-white/70 dark:border-white/10 dark:bg-white/[0.04] sm:grid-cols-3">
          <div className="flex flex-col gap-1.5 border-b border-neutral-200 px-4 py-4 dark:border-white/10 sm:border-b-0 sm:border-r sm:px-5">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-400 dark:text-neutral-500">
              <Clock className="h-3 w-3" strokeWidth={1.8} />
              Last updated
            </span>
            <span className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
              {updatedLabel}
            </span>
          </div>
          <div className="flex flex-col gap-1.5 border-b border-neutral-200 px-4 py-4 dark:border-white/10 sm:border-b-0 sm:border-r sm:px-5">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-400 dark:text-neutral-500">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.8} />
              Applies to
            </span>
            <span className="text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
              Student workspace
            </span>
          </div>
          <div className="flex flex-col gap-1.5 px-4 py-4 sm:px-5">
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-400 dark:text-neutral-500">
              <FileText className="h-3 w-3" strokeWidth={1.8} />
              Support
            </span>
            <Link
              href="/contact"
              className="text-[13px] font-medium text-neutral-800 transition-colors hover:text-neutral-500 dark:text-neutral-200 dark:hover:text-neutral-400"
            >
              Contact Studora -&gt;
            </Link>
          </div>
        </div>
      </div>

      {/* Divider */}
      <hr className="mb-9 border-neutral-100 dark:border-white/10" />

      {/* Quick summary */}
      <div className="mb-10">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-400 dark:text-neutral-500">
          Quick summary
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {highlights.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-xl bg-neutral-50 px-3 py-3 dark:bg-white/[0.04] sm:px-4"
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-700 dark:text-neutral-200"
                strokeWidth={2.5}
              />
              <span className="text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sections */}
      <div className="flex flex-col">
        {sections.map((section, i) => (
          <div
            key={section.title}
            className="border-t border-neutral-100 py-8 last:border-b dark:border-white/10"
          >
            <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[180px_1fr] md:gap-10">
              {/* Sidebar */}
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-neutral-300 dark:text-neutral-600">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h2 className="font-serif text-[18px] font-normal leading-snug text-neutral-900 dark:text-neutral-100 sm:text-[20px]">
                  {section.title}
                </h2>
              </div>
              {/* Body */}
              <div className="space-y-4">
                {section.body.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-[13.5px] leading-[1.85] text-neutral-500 dark:text-neutral-400 sm:text-[14px]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
