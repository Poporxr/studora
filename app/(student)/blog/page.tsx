import { StudentLinkGrid, StudentPageShell } from "../_components/student-shell";

export default function BlogPage() {
  return (
    <StudentPageShell
      title="Student blog"
      description="This route can hold article cards, category filters, featured posts, and student-written content."
    >
      <StudentLinkGrid
        items={[
          {
            href: "/blog/how-to-study-smarter",
            label: "How to Study Smarter",
            hint: "Example slug route for an individual blog post.",
          },
          {
            href: "/blog/exam-week-survival-guide",
            label: "Exam Week Survival Guide",
            hint: "Example slug route for a second article page.",
          },
        ]}
      />
    </StudentPageShell>
  );
}
