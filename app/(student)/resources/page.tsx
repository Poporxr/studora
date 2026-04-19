import { StudentLinkGrid, StudentPageShell } from "../_components/student-shell";

const resourceLinks = [
  {
    href: "/resources/cmp201-lecture-notes",
    label: "Lecture Notes",
    hint: "Browse concise notes, handouts, and revision-friendly materials.",
  },
  {
    href: "/resources/cmp201-past-questions",
    label: "Past Questions",
    hint: "Open practice questions, exam prep files, and worked examples.",
  },
  {
    href: "/resources/ai-study-guides",
    label: "Study Guides",
    hint: "Explore curated guides, summaries, and smart revision resources.",
  },
];

export default function ResourcesPage() {
  return (
    <StudentPageShell
      title="Resources"
      description="Find lecture notes, past questions, revision guides, and useful study materials in one place."
      eyebrow="Student Hub"
    >
      <StudentLinkGrid items={resourceLinks} />
    </StudentPageShell>
  );
}
