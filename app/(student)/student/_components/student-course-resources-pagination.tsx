import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPages(currentPage: number, totalPages: number) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, "...", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "...", currentPage, "...", totalPages];
}

export function StudentCourseResourcesPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex items-center justify-center gap-2 pt-1">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:pointer-events-none disabled:opacity-45"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
      </button>

      {pages.map((page, index) =>
        typeof page === "string" ? (
          <span
            key={`ellipsis-${index}`}
            className="inline-flex h-10 w-8 items-center justify-center text-[13px] font-semibold text-[var(--student-text-soft)]"
          >
            ...
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`inline-flex h-10 min-w-10 items-center justify-center rounded-[12px] border px-3 text-[13px] font-semibold transition ${
              currentPage === page
                ? "border-[var(--student-accent-border)] bg-[var(--student-accent)] text-white shadow-[0_10px_22px_rgba(29,155,240,0.22)]"
                : "border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text)] hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)]"
            }`}
          >
            {page}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--student-border)] bg-[var(--student-surface)] text-[var(--student-text-muted)] transition hover:border-[var(--student-accent-border)] hover:text-[var(--student-accent)] disabled:pointer-events-none disabled:opacity-45"
      >
        <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
      </button>
    </div>
  );
}
