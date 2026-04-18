import Link from "next/link";
import { StudentLinkGrid, StudentPageShell } from "../../../_components/student-shell";

export default async function CourseResourcesPage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  const normalizedCode = courseCode.toUpperCase();

  return (
    <StudentPageShell
      eyebrow="Course Resources"
      title={`${normalizedCode} resources`}
      description={`This nested route can hold lecture slides, reading materials, assignments, and downloadable assets for ${normalizedCode}.`}
    >
      <StudentLinkGrid
        items={[
          {
            href: `/resources/${courseCode.toLowerCase()}-lecture-notes`,
            label: "Sample lecture notes",
            hint: "Open a standalone resource detail page using the resource slug route.",
          },
          {
            href: `/courses/${courseCode}`,
            label: "Back to course overview",
            hint: "Return to the main course page for the selected course.",
          },
        ]}
      />
      <div className="rounded-3xl border border-dashed border-emerald-300 bg-emerald-50 p-6 text-sm leading-7 text-emerald-950 shadow-[0_18px_48px_rgba(16,185,129,0.08)] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100 dark:shadow-none">
        Resource namespace ready for uploads, permission checks, and download actions.
        {" "}
        <Link href={`/courses/${courseCode}`} className="font-semibold underline">
          Open {normalizedCode}
        </Link>
      </div>
    </StudentPageShell>
  );
}
