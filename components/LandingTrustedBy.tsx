import { BadgeCheck, Building2, LibraryBig, School2 } from "lucide-react";

const trustedPartners = [
  {
    name: "Scholars Guild",
    mark: "SG",
    note: "Academic support",
    tone: "bg-[var(--student-accent-soft)] text-[var(--student-accent)]",
  },
  {
    name: "Campus Union",
    mark: "CU",
    note: "Student services",
    tone: "bg-cyan-500/10 text-cyan-700",
  },
  {
    name: "Study Senate",
    mark: "SS",
    note: "Peer learning",
    tone: "bg-emerald-500/10 text-emerald-700",
  },
  {
    name: "Learning Board",
    mark: "LB",
    note: "Academic planning",
    tone: "bg-amber-500/10 text-amber-700",
  },
  {
    name: "Uni Network",
    mark: "UN",
    note: "Campus community",
    tone: "bg-indigo-500/10 text-indigo-700",
  },
  {
    name: "Course Circle",
    mark: "CC",
    note: "Shared resources",
    tone: "bg-sky-500/10 text-sky-700",
  },
] as const;

export default function LandingTrustedBy() {
  return (
    <section className="mt-12 px-1 py-2 sm:px-0">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--student-accent-border)] bg-[var(--student-accent-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)] sm:px-3.5 sm:text-[11px]">
            <BadgeCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
            Trusted By Student Communities
          </div>

          <h2 className="mt-4 text-[1.7rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.15rem] lg:text-[2.45rem]">
            Built for focused learners, campus teams, and modern study culture.
          </h2>

          <p className="mx-auto mt-3 max-w-2xl px-2 text-[13px] leading-6 text-[var(--student-text-muted)] sm:px-0 sm:text-[15px] sm:leading-7">
            Studora feels educational first: organized, credible, and calm, with
            the polish of a modern product instead of a noisy generic SaaS page.
          </p>
        </div>

        <div className="mt-7 grid gap-2.5 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3 lg:gap-3">
          {trustedPartners.map((partner, index) => (
            <div
              key={partner.name}
              className="group rounded-[18px] border border-[var(--student-border)] bg-white/72 px-3.5 py-3.5 shadow-[0_10px_28px_rgba(15,23,42,0.04)] transition hover:border-[var(--student-accent-border)] hover:bg-white sm:rounded-[20px] sm:px-4 sm:py-4"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[12px] font-semibold sm:h-11 sm:w-11 sm:rounded-[14px] sm:text-[13px] ${partner.tone}`}
                >
                  {partner.mark}
                </span>

                <div className="min-w-0">
                  <p className="text-[13px] font-semibold tracking-tight text-[var(--student-text)] sm:text-[14px]">
                    {partner.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--student-text-muted)] sm:text-[12px]">
                    {partner.note}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 text-[10px] text-[var(--student-text-soft)] sm:mt-4 sm:text-[11px]">
                {index % 3 === 0 ? (
                  <School2 className="h-3.5 w-3.5" strokeWidth={2.1} />
                ) : index % 3 === 1 ? (
                  <LibraryBig className="h-3.5 w-3.5" strokeWidth={2.1} />
                ) : (
                  <Building2 className="h-3.5 w-3.5" strokeWidth={2.1} />
                )}
                <span>Academic ecosystem partner</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
