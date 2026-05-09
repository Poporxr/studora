import Link from "next/link";

export function StudentSectionHeader({
  title,
  href,
  action = "See All",
}: {
  title: string;
  href: string;
  action?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-[18px] font-semibold tracking-tight text-[var(--student-text)]">
        {title}
      </h2>
      <Link
        href={href}
        className="text-[14px] font-semibold text-[var(--student-accent)] transition hover:text-[var(--student-accent)]"
      >
        {action}
      </Link>
    </div>
  );
}
