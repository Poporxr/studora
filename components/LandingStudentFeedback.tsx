import { Quote, Star } from "lucide-react";

const feedbackItems = [
  {
    quote:
      "I stopped jumping between random apps. My course materials, quizzes, and weekly plan are finally in one place.",
    name: "Ada N.",
    meta: "200 Level, Computer Science",
  },
  {
    quote:
      "The flashcard and quiz tools make revision faster, especially when I only have a short window before class.",
    name: "Michael O.",
    meta: "300 Level, Engineering",
  },
  {
    quote:
      "What I like most is how calm the app feels. It helps me focus instead of adding more clutter to my study routine.",
    name: "Ruth E.",
    meta: "100 Level, Social Sciences",
  },
] as const;

export default function LandingStudentFeedback() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="max-w-[700px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--student-accent)]">
          Student Feedback
        </p>
        <h2 className="mt-3 text-[1.8rem] font-semibold tracking-[-0.05em] text-[var(--student-text)] sm:text-[2.2rem]">
          Positive signals from real study routines.
        </h2>
        <p className="mt-3 text-[14px] leading-7 text-[var(--student-text-muted)] sm:text-[15px]">
          The goal is not to overwhelm students with more software. It is to
          give them a calmer, more useful place to study every week.
        </p>
      </div>

      <div className="mt-7 grid gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-3">
        {feedbackItems.map((item) => (
          <article
            key={item.name}
            className="rounded-[18px] border border-[var(--student-border)] bg-white/84 px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--student-accent-soft)] text-[var(--student-accent)]">
                <Quote className="h-4 w-4" strokeWidth={2.1} />
              </span>

              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="h-3.5 w-3.5 fill-current"
                    strokeWidth={1.8}
                  />
                ))}
              </div>
            </div>

            <p className="mt-4 text-[13.5px] leading-6 text-[var(--student-text-muted)]">
              "{item.quote}"
            </p>

            <div className="mt-4 border-t border-[var(--student-border)] pt-3">
              <p className="text-[14px] font-semibold text-[var(--student-text)]">
                {item.name}
              </p>
              <p className="mt-1 text-[12.5px] text-[var(--student-text-muted)]">
                {item.meta}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
