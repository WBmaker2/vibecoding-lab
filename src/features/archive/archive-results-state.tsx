interface ArchiveAdditionalFilter {
  id: string;
  label: string;
  type?: "structured" | "interpreted" | "saved" | "recent";
}

interface ArchiveResultsStateProps {
  additionalFilters?: ArchiveAdditionalFilter[];
  activeTags: string[];
  onRemoveFilter?: (filterId: string) => void;
  onReset: () => void;
  query: string;
  resultCount: number;
  sortLabel?: string;
  totalCount?: number;
}

type ActiveFilterChip = Omit<ArchiveAdditionalFilter, "type"> & {
  type: "structured" | "interpreted" | "saved" | "recent" | "tag" | "query";
};

function buildActiveFilters(
  query: string,
  activeTags: string[],
  additionalFilters: ArchiveAdditionalFilter[]
): ActiveFilterChip[] {
  const trimmedQuery = query.trim();

  return [
    ...additionalFilters.map((filter) => ({
      ...filter,
      type: filter.type ?? ("structured" as const)
    })),
    ...activeTags.map((tag) => ({
      id: `tag:${tag}`,
      label: `#${tag}`,
      type: "tag" as const
    })),
    ...(trimmedQuery.length > 0
      ? [
          {
            id: "query",
            label: `검색어 "${trimmedQuery}"`,
            type: "query" as const
          }
        ]
      : [])
  ];
}

export function ArchiveResultsState({
  additionalFilters = [],
  activeTags,
  onRemoveFilter,
  onReset,
  query,
  resultCount,
  sortLabel,
  totalCount
}: ArchiveResultsStateProps) {
  const activeFilters = buildActiveFilters(query, activeTags, additionalFilters);
  const hasFilters = activeFilters.length > 0;

  return (
    <section aria-live="polite" className="archive-results-state">
      <div className="archive-results-state-copy">
        <p className="archive-results-state-title">
          <strong>{resultCount}</strong>개의 앱
          {totalCount !== undefined && totalCount !== resultCount ? (
            <span className="archive-results-total"> · 전체 {totalCount}개</span>
          ) : null}
        </p>
        <p className="archive-results-state-detail">
          {hasFilters
            ? "조건 칩을 눌러 하나씩 빼거나, 필터 초기화로 모두 지울 수 있습니다."
            : "대표 태그를 누르거나 검색어를 입력해 원하는 앱을 빠르게 좁혀보세요."}
          {sortLabel ? <span className="archive-results-sort">정렬: {sortLabel}</span> : null}
        </p>
      </div>

      {hasFilters ? (
        <div className="archive-results-active">
          <div
            aria-label="활성 필터"
            className="archive-results-filter-list"
            role="list"
          >
            {activeFilters.map((filter) => (
              <span key={filter.id} role="listitem">
                <button
                  aria-label={`${filter.label} 조건 제거`}
                  className={`archive-state-chip${
                    filter.type === "query" ? " is-query" : ""
                  }${filter.type === "interpreted" ? " is-interpreted" : ""}`}
                  disabled={!onRemoveFilter}
                  onClick={() => onRemoveFilter?.(filter.id)}
                  type="button"
                >
                  <span>{filter.label}</span>
                  {onRemoveFilter ? (
                    <span aria-hidden="true" className="archive-state-chip-remove">
                      ×
                    </span>
                  ) : null}
                </button>
              </span>
            ))}
          </div>

          <button
            className="reset-filters-button"
            onClick={onReset}
            type="button"
          >
            필터 초기화
          </button>
        </div>
      ) : null}
    </section>
  );
}
