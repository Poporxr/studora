const steps = [
  {
    number: "01",
    title: "Add your courses",
    description:
      "Start with the subjects you are taking so your materials and study flow stay organized from the beginning.",
  },
  {
    number: "02",
    title: "Open what you need",
    description:
      "Browse resources, notes, and saved materials quickly without jumping through different tools or pages.",
  },
  {
    number: "03",
    title: "Study with the right tool",
    description:
      "Turn notes into summaries, flashcards, quizzes, or a weekly plan depending on how you want to revise.",
  },
] as const;

export default function LandingHowItWorks() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="max-w-[680px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
          How It Works
        </p>
        <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
          A simple study flow from start to finish.
        </h2>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
          The product is built around a straightforward routine: set up your
          courses, find what you need, and study with tools that match the task.
        </p>
      </div>

      <div className="mt-7 grid gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-3">
        {steps.map((step) => (
          <article
            key={step.number}
            className="rounded-[18px] border border-[var(--student-border)] bg-white/82 px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
          >
            <p className="text-[12px] font-semibold tracking-[0.08em] text-[var(--student-accent)]">
              {step.number}
            </p>
            <h3 className="mt-3 text-[16px] font-semibold tracking-tight text-[var(--student-text)]">
              {step.title}
            </h3>
            <p className="mt-2 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
              {step.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
