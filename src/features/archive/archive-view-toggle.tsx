"use client";

export type ArchiveViewMode = "grid" | "list";

interface ArchiveViewToggleProps {
  onChange: (mode: ArchiveViewMode) => void;
  value: ArchiveViewMode;
}

export function ArchiveViewToggle({ onChange, value }: ArchiveViewToggleProps) {
  return (
    <div aria-label="보기 방식" className="archive-view-toggle" role="group">
      <button
        aria-pressed={value === "grid"}
        className={`archive-view-toggle-button${value === "grid" ? " is-active" : ""}`}
        onClick={() => onChange("grid")}
        type="button"
      >
        카드 보기
      </button>
      <button
        aria-pressed={value === "list"}
        className={`archive-view-toggle-button${value === "list" ? " is-active" : ""}`}
        onClick={() => onChange("list")}
        type="button"
      >
        목록 보기
      </button>
    </div>
  );
}
