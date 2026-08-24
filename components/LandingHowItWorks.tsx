const steps = [
  {
    number: "01",
    title: "Set up your academic profile",
    description: "Choose your faculty, department, level, and semester so Studora can personalise your resource feed.",
  },
  {
    number: "02",
    title: "Browse your resource feeds",
    description: "Switch between resources from your university and materials from other Nigerian universities.",
  },
  {
    number: "03",
    title: "Discuss, save, and study",
    description: "Open posts, comment, react, preview files, download resources, and ask Sage when deeper study help is needed.",
  },
] as const;

export default function LandingHowItWorks() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)] mb-3">
            How it works
          </p>
          <h2 className="text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem] mb-3">
            From onboarding to the right material.
          </h2>
          <p className="text-[14px] leading-7 text-[var(--student-text-muted)] max-w-[48ch]">
            Studora starts by understanding where you study, then turns academic resources into a searchable, social feed you keep coming back to.
          </p>
        </div>
        <div className="rounded-[14px] border border-[var(--student-border)] bg-white/80 overflow-hidden divide-y divide-[var(--student-border)]">
          {steps.map((step) => (
            <div key={step.number} className="flex gap-3 p-4">
              <div className="h-7 w-7 shrink-0 flex items-center justify-center rounded-[8px] bg-blue-50 text-blue-800 text-[11px] font-medium mt-0.5">
                {step.number}
              </div>
              <div>
                <p className="text-[13.5px] font-medium text-[var(--student-text)] mb-1">{step.title}</p>
                <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
