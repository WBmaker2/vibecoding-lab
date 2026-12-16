"use client";

import {
  ARCHIVE_COLLECTIONS,
  type ArchiveCollectionPreset
} from "./archive-collections-data";

export { ARCHIVE_COLLECTIONS };
export type { ArchiveCollectionPreset };

interface ArchiveCollectionsProps {
  activeId?: string | null;
  counts?: Record<string, number>;
  onSelect: (collection: ArchiveCollectionPreset) => void;
}

export function ArchiveCollections({
  activeId = null,
  counts,
  onSelect
}: ArchiveCollectionsProps) {
  return (
    <nav aria-label="빠른 수업 모음" className="archive-collections">
      <p className="archive-collections-label">빠른 수업 모음</p>
      <div className="archive-collection-list">
        {ARCHIVE_COLLECTIONS.map((collection) => (
          <button
            aria-pressed={activeId === collection.id}
            className={`archive-collection-button${activeId === collection.id ? " is-active" : ""}`}
            key={collection.id}
            onClick={() => onSelect(collection)}
            type="button"
          >
            <span>{collection.label}</span>
            {counts && counts[collection.id] !== undefined ? (
              <span aria-hidden="true" className="archive-collection-count">
                {counts[collection.id]}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </nav>
  );
}
