import { landingProductPoints } from "@/components/landing-page-data";

export default function LandingWhySection() {
  return (
    <section className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
      <div className="rounded-[28px] border border-[var(--student-border)] bg-[linear-gradient(180deg,rgba(255,255,255,0.92)_0%,rgba(244,247,251,0.92)_100%)] p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
          Why it feels better
        </p>
        <h2 className="mt-3 text-[28px] font-semibold tracking-[-0.05em] text-[var(--student-text)]">
          A landing page that matches the product instead of overselling it.
        </h2>
        <p className="mt-4 text-[15px] leading-7 text-[var(--student-text-muted)]">
          The experience stays light, structured, and focused on what matters:
          studying, planning, and accessing tools quickly.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {landingProductPoints.map((point, index) => (
          <div
            key={point}
            className="rounded-[24px] border border-[var(--student-border)] bg-white/82 p-5 backdrop-blur-sm"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--student-accent)]">
              0{index + 1}
            </p>
            <p className="mt-3 text-[15px] leading-7 text-[var(--student-text-muted)]">
              {point}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
