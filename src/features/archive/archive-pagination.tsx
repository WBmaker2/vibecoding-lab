"use client";

export type PaginationItem = number | "ellipsis-start" | "ellipsis-end";

export function getPaginationItems(
  currentPage: number,
  totalPages: number
): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1
  ]);
  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    pages.add(totalPages - 3);
  }

  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);
  const items: PaginationItem[] = [];

  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) {
      items.push(previous === 1 ? "ellipsis-start" : "ellipsis-end");
    }
    items.push(page);
  });

  return items;
}

interface ArchivePaginationProps {
  currentPage: number;
  label?: string;
  onPageChange: (page: number) => void;
  totalPages: number;
}

export function ArchivePagination({
  currentPage,
  label = "앱 목록 페이지",
  onPageChange,
  totalPages
}: ArchivePaginationProps) {
  if (totalPages <= 1) return null;

  const items = getPaginationItems(currentPage, totalPages);

  return (
    <nav aria-label={label} className="archive-pagination">
      <button
        className="archive-pagination-button"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        이전
      </button>
      <div className="archive-pagination-pages">
        {items.map((item) =>
          typeof item === "number" ? (
            <button
              aria-current={item === currentPage ? "page" : undefined}
              aria-label={`${item}페이지`}
              className={`archive-pagination-button${item === currentPage ? " is-current" : ""}`}
              key={item}
              onClick={() => onPageChange(item)}
              type="button"
            >
              {item}
            </button>
          ) : (
            <span aria-hidden="true" className="archive-pagination-ellipsis" key={item}>
              …
            </span>
          )
        )}
      </div>
      <button
        className="archive-pagination-button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        다음
      </button>
    </nav>
  );
}

interface ArchivePageJumpProps {
  currentPage: number;
  onPageChange: (page: number) => void;
  totalPages: number;
}

export function ArchivePageJump({
  currentPage,
  onPageChange,
  totalPages
}: ArchivePageJumpProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="앱 목록 페이지 빠른 이동" className="archive-page-jump">
      <button
        aria-label="이전 페이지로 이동"
        className="archive-page-jump-button"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        이전
      </button>
      <label className="archive-page-jump-select">
        <span>페이지</span>
        <select
          aria-label="페이지 선택"
          onChange={(event) => onPageChange(Number(event.target.value))}
          value={currentPage}
        >
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (page) => (
              <option key={page} value={page}>
                {page} / {totalPages}
              </option>
            )
          )}
        </select>
      </label>
      <button
        aria-label="다음 페이지로 이동"
        className="archive-page-jump-button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        다음
      </button>
    </nav>
  );
}
