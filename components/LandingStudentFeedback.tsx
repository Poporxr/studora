import { MessageCircle, School, Star } from "lucide-react";

const feedbackItems = [
  {
    quote:
      "Finding notes in a feed makes more sense than digging through random group chats.",
    name: "Ada N.",
    meta: "Computer Science, 200L",
    school: "University of Lagos",
    tone: "bg-blue-50 text-blue-700",
    icon: School,
  },
  {
    quote:
      "I like that I can open a resource, see who uploaded it, save it, and check the comments before downloading.",
    name: "Michael O.",
    meta: "Mechanical Engineering, 300L",
    school: "FUTO",
    tone: "bg-violet-50 text-violet-700",
    icon: MessageCircle,
  },
  {
    quote:
      "The across-universities feed is useful when my department does not have enough past questions yet.",
    name: "Ruth E.",
    meta: "Social Sciences, 100L",
    school: "University of Ibadan",
    tone: "bg-green-50 text-green-700",
    icon: School,
  },
] as const;

export default function LandingStudentFeedback() {
  return (
    <section className="mt-16 sm:mt-20">
      <div className="mb-7 max-w-[560px]">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)]">
          Student feedback
        </p>
        <h2 className="mb-3 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem]">
          Built for the way students already share materials.
        </h2>
        <p className="text-[14px] leading-7 text-[var(--student-text-muted)]">
          The product direction is simple: make academic uploads easier to find,
          trust, discuss, save, and study from.
        </p>
      </div>

      <div className="grid gap-2.5 md:grid-cols-3">
        {feedbackItems.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.name}
              className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-[9px] ${item.tone}`}>
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>

                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      className="h-3 w-3 fill-current"
                      strokeWidth={1.7}
                    />
                  ))}
                </div>
              </div>

              <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">
                &quot;{item.quote}&quot;
              </p>

              <div className="mt-4 border-t border-[var(--student-border)] pt-3">
                <p className="text-[13.5px] font-medium text-[var(--student-text)]">
                  {item.name}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--student-text-muted)]">
                  {item.meta}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[var(--student-text-soft)]">
                  {item.school}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
