"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type {
  AppAudience,
  AppInteractionType,
  GradeBand
} from "@/lib/apps/metadata";
import type { PublicAppRecord } from "@/lib/apps/types";
import {
  filterApps,
  matchesAppFilters,
  sortApps,
  type AppFilters,
  type AppSort
} from "@/lib/search/filter-apps";
import { getRepresentativeTags } from "@/lib/apps/representative-tags";
import { AppCard } from "./app-card";
import { AppListItem } from "./app-list-item";
import {
  getCollectionCounts,
  type ArchiveCollectionPreset
} from "./archive-collections-data";
import { ArchiveFilterPanel } from "./archive-filter-panel";
import {
  AUDIENCE_LABELS,
  GRADE_BAND_LABELS,
  getArchiveFilterOptions,
  INTERACTION_LABELS
} from "./archive-filter-options";
import { ArchiveHero } from "./archive-hero";
import {
  ArchivePageJump,
  ArchivePagination
} from "./archive-pagination";
import { ArchiveResultsState } from "./archive-results-state";
import {
  ArchiveViewToggle,
  type ArchiveViewMode
} from "./archive-view-toggle";
import { EmptyState } from "./empty-state";
import {
  interpretArchiveQuery,
  removeQueryTokens
} from "./archive-query-interpretation";
import {
  readArchiveUrlState,
  toggleValue,
  writeArchiveUrlState
} from "./archive-url-state";
import { useArchiveLocalHistory } from "./use-archive-local-history";

const PAGE_SIZE = 24;
const VIEW_STORAGE_KEY = "hvc-archive-view";

interface ArchivePageProps {
  initialApps: PublicAppRecord[];
}

const SORT_LABELS: Record<AppSort, string> = {
  relevance: "관련도",
  updated: "최근 수정",
  title: "가나다순",
  created: "최근 등록"
};

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false)
  );
}

export function ArchivePage({ initialApps }: ArchivePageProps) {
  const baseOptions = useMemo(
    () => getArchiveFilterOptions(initialApps),
    [initialApps]
  );
  const baseSubjectValues = useMemo(
    () => baseOptions.subjects.map((option) => option.value),
    [baseOptions]
  );
  const [query, setQuery] = useState("");
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [gradeBands, setGradeBands] = useState<GradeBand[]>([]);
  const [audience, setAudience] = useState<AppAudience | "all">("all");
  const [interactionTypes, setInteractionTypes] = useState<AppInteractionType[]>([]);
  const [sort, setSort] = useState<AppSort>("created");
  const [page, setPage] = useState(1);
  const [showRecent, setShowRecent] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ArchiveViewMode>("grid");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isUrlReady, setIsUrlReady] = useState(false);
  const hasInteractedRef = useRef(false);
  const appGridRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const wasMobileFiltersOpenRef = useRef(false);
  const shouldScrollToPageRef = useRef(false);
  const appIds = useMemo(() => initialApps.map((app) => app.id), [initialApps]);
  const {
    clearFavorites: clearStoredFavorites,
    clearRecent: clearStoredRecent,
    favoriteIds,
    recentIds,
    recordRecent,
    toggleFavorite
  } = useArchiveLocalHistory(appIds);

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of initialApps) {
      for (const tag of new Set(app.tags)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort(
        ([leftTag, leftCount], [rightTag, rightCount]) =>
          rightCount - leftCount || leftTag.localeCompare(rightTag, "ko")
      )
      .map(([tag]) => tag);
  }, [initialApps]);
  const representativeTags = useMemo(
    () => getRepresentativeTags(initialApps),
    [initialApps]
  );
  const collectionCounts = useMemo(
    () => getCollectionCounts(initialApps),
    [initialApps]
  );

  const interpretedQuery = useMemo(
    () => interpretArchiveQuery(query, baseSubjectValues),
    [baseSubjectValues, query]
  );
  const explicitFilters = useMemo<AppFilters>(
    () => ({
      audience,
      gradeBands,
      interactionTypes,
      subjects: selectedSubjects
    }),
    [audience, gradeBands, interactionTypes, selectedSubjects]
  );
  const filterOptions = useMemo(
    () =>
      getArchiveFilterOptions(initialApps, {
        activeTags,
        filters: explicitFilters,
        interpretedFilters: interpretedQuery.filters,
        query: interpretedQuery.freeText
      }),
    [activeTags, explicitFilters, initialApps, interpretedQuery]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (stored === "grid" || stored === "list") {
        setViewMode(stored);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (hasInteractedRef.current) return;
      const state = readArchiveUrlState(window.location.search, baseOptions);
      setQuery(state.query);
      setActiveTags(state.activeTags);
      setSelectedSubjects(state.selectedSubjects);
      setGradeBands(state.gradeBands);
      setAudience(state.audience);
      setInteractionTypes(state.interactionTypes);
      setSort(state.sort);
      setPage(state.page);
      setShowRecent(state.recentOnly);
      setShowFavorites(state.savedOnly);
      setActiveCollectionId(state.collection);
      setIsUrlReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [baseOptions]);

  useEffect(() => {
    if (!isMobileFiltersOpen) {
      if (wasMobileFiltersOpenRef.current) {
        wasMobileFiltersOpenRef.current = false;
        filterTriggerRef.current?.focus();
      }
      return;
    }

    wasMobileFiltersOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileFiltersOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileFiltersOpen]);

  const visibleInterpretedChips = interpretedQuery.chips.filter((chip) => {
    if (chip.field === "subject") return !selectedSubjects.includes(chip.value);
    if (chip.field === "grade") return !gradeBands.includes(chip.value as GradeBand);
    if (chip.field === "interaction") {
      return !interactionTypes.includes(chip.value as AppInteractionType);
    }
    if (chip.field === "audience") return audience !== chip.value;
    return true;
  });

  const filteredApps = useMemo(() => {
    const queried = filterApps(
      initialApps,
      interpretedQuery.freeText,
      activeTags,
      explicitFilters
    );
    const structured = interpretedQuery.filters
      ? queried.filter((app) => matchesAppFilters(app, interpretedQuery.filters))
      : queried;

    return sortApps(
      structured
        .filter((app) => !showFavorites || favoriteIds.includes(app.id))
        .filter((app) => !showRecent || recentIds.includes(app.id)),
      sort,
      interpretedQuery.freeText
    );
  }, [
    activeTags,
    explicitFilters,
    favoriteIds,
    initialApps,
    interpretedQuery,
    recentIds,
    showFavorites,
    showRecent,
    sort
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleApps = filteredApps.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const returnSearch = writeArchiveUrlState({
    activeTags,
    audience,
    collection: activeCollectionId,
    gradeBands,
    interactionTypes,
    page: safePage,
    query,
    recentOnly: showRecent,
    savedOnly: showFavorites,
    selectedSubjects,
    sort
  });
  const selectedFilterCount =
    activeTags.length +
    selectedSubjects.length +
    gradeBands.length +
    interactionTypes.length +
    visibleInterpretedChips.length +
    (audience === "all" ? 0 : 1);
  const activeStructuredFilters = [
    ...selectedSubjects.map((value) => ({
      id: `subject:${value}`,
      label: `교과 ${value}`,
      type: "structured" as const
    })),
    ...gradeBands.map((value) => ({
      id: `grade:${value}`,
      label: GRADE_BAND_LABELS[value],
      type: "structured" as const
    })),
    ...(audience !== "all"
      ? [
          {
            id: `audience:${audience}`,
            label: AUDIENCE_LABELS[audience],
            type: "structured" as const
          }
        ]
      : []),
    ...interactionTypes.map((value) => ({
      id: `interaction:${value}`,
      label: INTERACTION_LABELS[value],
      type: "structured" as const
    })),
    ...visibleInterpretedChips.map((chip) => ({
      id: chip.id,
      label: chip.label,
      type: "interpreted" as const
    })),
    ...(showFavorites
      ? [
          {
            id: "saved",
            label: `내 보관함 ${favoriteIds.length}개`,
            type: "saved" as const
          }
        ]
      : []),
    ...(showRecent
      ? [
          {
            id: "recent",
            label: `최근 사용 ${recentIds.length}개`,
            type: "recent" as const
          }
        ]
      : [])
  ];

  useEffect(() => {
    if (!isUrlReady) return;
    const nextSearch = writeArchiveUrlState({
      activeTags,
      audience,
      collection: activeCollectionId,
      gradeBands,
      interactionTypes,
      page: safePage,
      query,
      recentOnly: showRecent,
      savedOnly: showFavorites,
      selectedSubjects,
      sort
    });
    const nextUrl = `${window.location.pathname}${nextSearch}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    activeCollectionId,
    activeTags,
    audience,
    gradeBands,
    interactionTypes,
    isUrlReady,
    page,
    query,
    recentIds,
    safePage,
    selectedSubjects,
    showFavorites,
    showRecent,
    sort
  ]);

  useEffect(() => {
    if (!shouldScrollToPageRef.current) return;
    shouldScrollToPageRef.current = false;

    const appGrid = appGridRef.current;
    if (!appGrid?.scrollIntoView) return;

    appGrid.focus({ preventScroll: true });
    appGrid.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });
  }, [safePage]);

  function markInteracted() {
    hasInteractedRef.current = true;
    setIsUrlReady(true);
  }

  function scheduleResultsScroll() {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const target = resultsRef.current;
      if (!target?.scrollIntoView) return;
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    });
  }

  function afterFilterChange() {
    setPage(1);
    if (!isMobileFiltersOpen) {
      scheduleResultsScroll();
    }
  }

  function closeMobileFilters() {
    setIsMobileFiltersOpen(false);
    scheduleResultsScroll();
  }

  function resetFilters() {
    markInteracted();
    const shouldCloseMobile = isMobileFiltersOpen;
    startTransition(() => {
      setActiveTags([]);
      setQuery("");
      setSelectedSubjects([]);
      setGradeBands([]);
      setAudience("all");
      setInteractionTypes([]);
      setSort("created");
      setPage(1);
      setShowRecent(false);
      setShowFavorites(false);
      setActiveCollectionId(null);
      setIsMobileFiltersOpen(false);
    });
    if (!shouldCloseMobile) {
      scheduleResultsScroll();
    }
  }

  function updateQuery(value: string) {
    markInteracted();
    setActiveCollectionId(null);
    setQuery(value);
    setPage(1);
  }

  function toggleTag(tag: string) {
    markInteracted();
    setActiveCollectionId(null);
    setActiveTags((current) => toggleValue(current, tag));
    afterFilterChange();
  }

  function changeAudience(value: AppAudience | "all") {
    markInteracted();
    setActiveCollectionId(null);
    setAudience(value);
    afterFilterChange();
  }

  function changeSort(value: AppSort) {
    markInteracted();
    setActiveCollectionId(null);
    setSort(value);
    afterFilterChange();
  }

  function selectCollection(collection: ArchiveCollectionPreset) {
    markInteracted();
    setActiveCollectionId(collection.id);
    setQuery("");
    setActiveTags([]);
    setSelectedSubjects(collection.subjects ?? []);
    setGradeBands(collection.gradeBands ?? []);
    setAudience(collection.audience ?? "all");
    setInteractionTypes(collection.interactionTypes ?? []);
    setShowRecent(false);
    setShowFavorites(false);
    setSort("created");
    afterFilterChange();
  }

  function toggleFavoritesView() {
    markInteracted();
    setActiveCollectionId(null);
    setShowRecent(false);
    setShowFavorites((current) => !current);
    afterFilterChange();
  }

  function toggleRecentView() {
    markInteracted();
    setActiveCollectionId(null);
    setShowFavorites(false);
    setShowRecent((current) => !current);
    afterFilterChange();
  }

  function clearFavoritesView() {
    if (favoriteIds.length === 0) return;
    if (!window.confirm("내 보관함에 저장한 앱을 모두 비울까요?")) return;
    clearStoredFavorites();
  }

  function clearRecentView() {
    if (recentIds.length === 0) return;
    if (!window.confirm("최근 사용 목록을 모두 비울까요?")) return;
    clearStoredRecent();
  }

  function changePage(value: number) {
    markInteracted();
    if (value === safePage) return;
    shouldScrollToPageRef.current = true;
    setPage(value);
  }

  function changeViewMode(mode: ArchiveViewMode) {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {
      // View preference is optional.
    }
  }

  function removeActiveFilter(filterId: string) {
    markInteracted();
    setActiveCollectionId(null);

    if (filterId.startsWith("tag:")) {
      const tag = filterId.slice(4);
      setActiveTags((current) => current.filter((value) => value !== tag));
    } else if (filterId.startsWith("subject:")) {
      const value = filterId.slice(8);
      setSelectedSubjects((current) =>
        current.filter((item) => item !== value)
      );
    } else if (filterId.startsWith("grade:")) {
      const value = filterId.slice(6) as GradeBand;
      setGradeBands((current) => current.filter((item) => item !== value));
    } else if (filterId.startsWith("interaction:")) {
      const value = filterId.slice(12) as AppInteractionType;
      setInteractionTypes((current) =>
        current.filter((item) => item !== value)
      );
    } else if (filterId.startsWith("audience:")) {
      setAudience("all");
    } else if (filterId === "query") {
      setQuery("");
    } else if (filterId === "saved") {
      setShowFavorites(false);
    } else if (filterId === "recent") {
      setShowRecent(false);
    } else if (filterId.startsWith("interpreted:")) {
      const chip = interpretedQuery.chips.find((item) => item.id === filterId);
      if (chip) {
        setQuery((current) => removeQueryTokens(current, chip.tokens));
      }
    }

    afterFilterChange();
  }

  return (
    <main className="page-shell archive-page">
      <ArchiveHero
        activeCollectionId={activeCollectionId}
        activeFilterCount={selectedFilterCount}
        activeTags={activeTags}
        collectionCounts={collectionCounts}
        filterButtonRef={filterTriggerRef}
        isFilterPanelOpen={isMobileFiltersOpen}
        onOpenFilters={() => setIsMobileFiltersOpen(true)}
        onSelectCollection={selectCollection}
        onQueryChange={updateQuery}
        onToggleTag={toggleTag}
        query={query}
        allTags={availableTags}
        representativeTags={representativeTags}
      />

      <div className="archive-browse-layout">
        {isMobileFiltersOpen ? (
          <div
            aria-hidden="true"
            className="archive-filter-backdrop"
            onClick={closeMobileFilters}
          />
        ) : null}
        <ArchiveFilterPanel
          audience={audience}
          gradeBands={gradeBands}
          interactionTypes={interactionTypes}
          isOpen={isMobileFiltersOpen}
          onAudienceChange={changeAudience}
          onClose={closeMobileFilters}
          onGradeBandToggle={(value) => {
            markInteracted();
            setActiveCollectionId(null);
            setGradeBands((current) => toggleValue(current, value));
            afterFilterChange();
          }}
          onInteractionTypeToggle={(value) => {
            markInteracted();
            setActiveCollectionId(null);
            setInteractionTypes((current) => toggleValue(current, value));
            afterFilterChange();
          }}
          onReset={resetFilters}
          onSubjectToggle={(value) => {
            markInteracted();
            setActiveCollectionId(null);
            setSelectedSubjects((current) => toggleValue(current, value));
            afterFilterChange();
          }}
          options={filterOptions}
          selectedSubjects={selectedSubjects}
        />

        <section className="archive-results" ref={resultsRef}>
          <div className="archive-results-toolbar">
            <ArchiveResultsState
              activeTags={activeTags}
              additionalFilters={activeStructuredFilters}
              onRemoveFilter={removeActiveFilter}
              onReset={resetFilters}
              query={query}
              resultCount={filteredApps.length}
              sortLabel={SORT_LABELS[sort]}
              totalCount={initialApps.length}
            />
            <div className="archive-results-toolbar-actions">
              <button
                aria-pressed={showFavorites}
                className={`archive-saved-toggle${showFavorites ? " is-active" : ""}`}
                onClick={toggleFavoritesView}
                type="button"
              >
                내 보관함 {favoriteIds.length > 0 ? favoriteIds.length : ""}
              </button>
              {showFavorites ? (
                <span className="archive-saved-hint">이 기기에만 저장</span>
              ) : null}
              {showFavorites && favoriteIds.length > 0 ? (
                <button
                  className="archive-saved-clear"
                  onClick={clearFavoritesView}
                  type="button"
                >
                  전체 비우기
                </button>
              ) : null}
              <button
                aria-pressed={showRecent}
                className={`archive-saved-toggle${showRecent ? " is-active" : ""}`}
                onClick={toggleRecentView}
                type="button"
              >
                최근 사용 {recentIds.length > 0 ? recentIds.length : ""}
              </button>
              {showRecent ? (
                <span className="archive-saved-hint">이 기기에만 저장</span>
              ) : null}
              {showRecent && recentIds.length > 0 ? (
                <button
                  className="archive-saved-clear"
                  onClick={clearRecentView}
                  type="button"
                >
                  전체 비우기
                </button>
              ) : null}
              <label className="archive-sort-control">
                <span>정렬</span>
                <select
                  aria-label="앱 정렬"
                  onChange={(event) => changeSort(event.target.value as AppSort)}
                  value={sort}
                >
                  <option value="relevance">관련도</option>
                  <option value="updated">최근 수정</option>
                  <option value="title">가나다순</option>
                  <option value="created">최근 등록</option>
                </select>
              </label>
              <ArchiveViewToggle onChange={changeViewMode} value={viewMode} />
            </div>
          </div>

          <ArchivePageJump
            currentPage={safePage}
            onPageChange={changePage}
            totalPages={totalPages}
          />

          {visibleApps.length > 0 ? (
            viewMode === "list" ? (
              <div
                aria-label={`앱 목록 ${safePage}페이지`}
                className="app-list"
                ref={appGridRef}
                role="region"
                tabIndex={-1}
              >
                {visibleApps.map((app) => (
                  <AppListItem
                    app={app}
                    isFavorite={favoriteIds.includes(app.id)}
                    key={app.id}
                    onRecordUse={recordRecent}
                    onToggleFavorite={toggleFavorite}
                    returnSearch={returnSearch}
                  />
                ))}
              </div>
            ) : (
              <div
                aria-label={`앱 목록 ${safePage}페이지`}
                className="app-grid"
                ref={appGridRef}
                role="region"
                tabIndex={-1}
              >
                {visibleApps.map((app) => (
                  <AppCard
                    app={app}
                    isFavorite={favoriteIds.includes(app.id)}
                    key={app.id}
                    onRecordUse={recordRecent}
                    onToggleFavorite={toggleFavorite}
                    returnSearch={returnSearch}
                  />
                ))}
              </div>
            )
          ) : (
            <EmptyState
              favoritesView={showFavorites}
              hasFilters={selectedFilterCount > 0}
              query={query}
              recentView={showRecent}
            />
          )}

          <ArchivePagination
            currentPage={safePage}
            onPageChange={changePage}
            totalPages={totalPages}
          />
        </section>
      </div>
    </main>
  );
}
