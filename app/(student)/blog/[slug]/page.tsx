import { StudentPageShell } from "../../_components/student-shell";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <StudentPageShell
      eyebrow="Blog Post"
      title={slug.replace(/-/g, " ")}
      description="This dynamic blog route is ready for article content, metadata, author profiles, and related post recommendations."
    >
      <div className="rounded-3xl border border-slate-200/80 bg-white/88 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[0_18px_50px_rgba(0,0,0,0.24)]">
        <p className="text-sm leading-7 text-slate-600 dark:text-zinc-400">
          Blog slug: <span className="font-semibold text-slate-950 dark:text-white">{slug}</span>
        </p>
      </div>
    </StudentPageShell>
  );
}
