import { landingValueProps } from "@/components/landing-page-data";

export default function LandingValueProps() {
  return (
    <section className="mt-12 grid gap-4 md:grid-cols-3">
      {landingValueProps.map((item) => {
        const Icon = item.icon;

        return (
          <article
            key={item.title}
            className="rounded-[24px] border border-[var(--student-border)] bg-white/82 p-5 backdrop-blur-sm"
          >
            <div className={`flex h-11 w-11 items-center justify-center rounded-[14px] ${item.tone}`}>
              <Icon className="h-5 w-5" strokeWidth={2.1} />
            </div>
            <h2 className="mt-4 text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
              {item.title}
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-[var(--student-text-muted)]">
              {item.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}
