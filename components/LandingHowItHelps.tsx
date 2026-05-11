import { Globe2, MessageCircle, School } from "lucide-react";

const helpItems = [
  {
    title: "Start with your school",
    description: "Onboarding uses your faculty, department, level, and semester to shape what you see first.",
    icon: School,
    tone: "bg-blue-50 text-blue-700",
  },
  {
    title: "Join resource discussions",
    description: "Open posts, preview files, comment, react, save, share, and follow useful uploaders.",
    icon: MessageCircle,
    tone: "bg-violet-50 text-violet-700",
  },
  {
    title: "Explore beyond campus",
    description: "Use the across-universities feed to find relevant materials from other schools in Nigeria.",
    icon: Globe2,
    tone: "bg-green-50 text-green-700",
  },
] as const;

export default function LandingHowItHelps() {
  return (
    <section id="about" className="mt-16 scroll-mt-28 sm:mt-20">
      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--student-accent)] mb-3">
        How Studora helps
      </p>
      <h2 className="text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] text-[var(--student-text)] sm:text-[2.2rem] mb-3 max-w-[520px]">
        Built around how students actually find materials.
      </h2>
      <p className="text-[14px] leading-7 text-[var(--student-text-muted)] mb-7 max-w-[52ch]">
        The core workflow is finding resources, understanding who shared them, discussing them, and keeping the best materials close.
      </p>
      <div className="grid gap-2.5 md:grid-cols-3">
        {helpItems.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rounded-[14px] border border-[var(--student-border)] bg-white/80 p-4">
              <div className={`h-8 w-8 flex items-center justify-center rounded-[9px] mb-3.5 ${item.tone}`}>
                <Icon className="h-4 w-4" strokeWidth={2} />
              </div>
              <h3 className="text-[13.5px] font-medium text-[var(--student-text)] mb-1.5">{item.title}</h3>
              <p className="text-[12.5px] leading-6 text-[var(--student-text-muted)]">{item.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}