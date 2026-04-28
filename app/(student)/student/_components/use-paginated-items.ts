import { useMemo, useState } from "react";

export function usePaginatedItems<T>(items: T[], pageSize: number) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, pageSize, safePage]);

  function resetPage() {
    setCurrentPage(1);
  }

  return {
    currentPage,
    paginatedItems,
    resetPage,
    safePage,
    setCurrentPage,
    totalPages,
  };
}
