interface AdminLibraryPaginationProps {
  currentPage: number;
  onPageChange: (page: number) => void;
  totalPages: number;
}

export function AdminLibraryPagination({
  currentPage,
  onPageChange,
  totalPages
}: AdminLibraryPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="관리자 앱 목록 페이지" className="admin-library-pagination">
      <button
        className="admin-secondary-button"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        이전
      </button>
      <label className="admin-library-page-select">
        <span>페이지</span>
        <select
          aria-label="관리자 앱 목록 페이지 선택"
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
        className="admin-secondary-button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        다음
      </button>
    </nav>
  );
}
