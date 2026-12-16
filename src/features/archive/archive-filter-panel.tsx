"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AppAudience,
  AppInteractionType,
  GradeBand
} from "@/lib/apps/metadata";
import {
  AUDIENCE_LABELS,
  GRADE_BAND_LABELS,
  INTERACTION_LABELS,
  type ArchiveFilterOptions
} from "./archive-filter-options";

interface ArchiveFilterPanelProps {
  audience: AppAudience | "all";
  gradeBands: GradeBand[];
  interactionTypes: AppInteractionType[];
  isOpen: boolean;
  onAudienceChange: (value: AppAudience | "all") => void;
  onClose: () => void;
  onGradeBandToggle: (value: GradeBand) => void;
  onInteractionTypeToggle: (value: AppInteractionType) => void;
  onReset: () => void;
  onSubjectToggle: (value: string) => void;
  selectedSubjects: string[];
  options: ArchiveFilterOptions;
}

function FilterOption({
  checked,
  count,
  label,
  onChange,
  value
}: {
  checked: boolean;
  count: number;
  label: string;
  onChange: () => void;
  value: string;
}) {
  return (
    <label
      className={`archive-filter-option${count === 0 && !checked ? " is-empty" : ""}`}
    >
      <input checked={checked} onChange={onChange} type="checkbox" value={value} />
      <span>{label}</span>
      <small>{count}</small>
    </label>
  );
}

export function ArchiveFilterPanel({
  audience,
  gradeBands,
  interactionTypes,
  isOpen,
  onAudienceChange,
  onClose,
  onGradeBandToggle,
  onInteractionTypeToggle,
  onReset,
  onSubjectToggle,
  selectedSubjects,
  options
}: ArchiveFilterPanelProps) {
  const [subjectQuery, setSubjectQuery] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => !element.hasAttribute("hidden"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const visibleSubjects = useMemo(() => {
    const normalizedQuery = subjectQuery.trim().toLocaleLowerCase("ko");
    return options.subjects.filter((option) => {
      const isSelected = selectedSubjects.includes(option.value);
      if (option.count === 0 && !isSelected) return false;
      if (!normalizedQuery) return true;
      return option.value.toLocaleLowerCase("ko").includes(normalizedQuery);
    });
  }, [options.subjects, selectedSubjects, subjectQuery]);

  const visibleAudiences = options.audiences.filter(
    (option) =>
      option.count > 0 ||
      option.value === "all" ||
      audience === option.value
  );
  const visibleGradeBands = options.gradeBands.filter(
    (option) => option.count > 0 || gradeBands.includes(option.value)
  );
  const visibleInteractionTypes = options.interactionTypes.filter(
    (option) =>
      option.count > 0 || interactionTypes.includes(option.value)
  );

  const selectedCount =
    selectedSubjects.length +
    gradeBands.length +
    interactionTypes.length +
    (audience === "all" ? 0 : 1);

  return (
    <aside
      aria-labelledby="archive-filter-panel-heading"
      aria-modal={isOpen ? "true" : undefined}
      className={`archive-filter-panel${isOpen ? " is-open" : ""}`}
      data-open={isOpen}
      id="archive-filter-panel"
      ref={panelRef}
      role={isOpen ? "dialog" : undefined}
      tabIndex={0}
    >
      <div className="archive-filter-panel-header">
        <div>
          <p className="archive-filter-eyebrow">Browse by fit</p>
          <h2 id="archive-filter-panel-heading">수업 조건으로 찾기</h2>
        </div>
        <button
          aria-label="필터 패널 닫기"
          className="archive-filter-close"
          onClick={onClose}
          ref={closeButtonRef}
          type="button"
        >
          닫기
        </button>
      </div>

      <div className="archive-filter-section">
        <p className="archive-filter-section-title">대상</p>
        <div className="archive-filter-options">
          {visibleAudiences.map((option) => (
            <label className="archive-filter-option" key={option.value}>
              <input
                checked={audience === option.value}
                name="archive-audience"
                onChange={() => onAudienceChange(option.value)}
                type="radio"
                value={option.value}
              />
              <span>{AUDIENCE_LABELS[option.value]}</span>
              <small>{option.count}</small>
            </label>
          ))}
        </div>
      </div>

      <div className="archive-filter-section">
        <p className="archive-filter-section-title">학년군</p>
        <div className="archive-filter-options">
          {visibleGradeBands.map((option) => (
            <FilterOption
              checked={gradeBands.includes(option.value)}
              count={option.count}
              key={option.value}
              label={GRADE_BAND_LABELS[option.value]}
              onChange={() => onGradeBandToggle(option.value)}
              value={option.value}
            />
          ))}
        </div>
      </div>

      <div className="archive-filter-section">
        <p className="archive-filter-section-title">활동 방식</p>
        <div className="archive-filter-options">
          {visibleInteractionTypes.map((option) => (
            <FilterOption
              checked={interactionTypes.includes(option.value)}
              count={option.count}
              key={option.value}
              label={INTERACTION_LABELS[option.value]}
              onChange={() => onInteractionTypeToggle(option.value)}
              value={option.value}
            />
          ))}
        </div>
      </div>

      <div className="archive-filter-section">
        <div className="archive-filter-section-heading">
          <p className="archive-filter-section-title">교과</p>
          <span className="archive-filter-section-count">
            {visibleSubjects.length}개
          </span>
        </div>
        <input
          aria-label="교과 찾기"
          className="archive-filter-search"
          onChange={(event) => setSubjectQuery(event.target.value)}
          placeholder="교과 이름 찾기"
          type="search"
          value={subjectQuery}
        />
        <div className="archive-filter-options archive-filter-subject-list">
          {visibleSubjects.length > 0 ? (
            visibleSubjects.map((option) => (
              <FilterOption
                checked={selectedSubjects.includes(option.value)}
                count={option.count}
                key={option.value}
                label={option.value}
                onChange={() => onSubjectToggle(option.value)}
                value={option.value}
              />
            ))
          ) : (
            <p className="archive-filter-empty">
              {subjectQuery.trim()
                ? "찾는 교과가 없습니다."
                : "현재 조건에 맞는 교과가 없습니다."}
            </p>
          )}
        </div>
      </div>

      <div className="archive-filter-panel-actions">
        <span>{selectedCount > 0 ? `조건 ${selectedCount}개 선택` : "조건 없음"}</span>
        <div className="archive-filter-panel-action-buttons">
          <button className="reset-filters-button" onClick={onReset} type="button">
            조건 초기화
          </button>
          <button
            className="archive-filter-apply-button"
            onClick={onClose}
            type="button"
          >
            필터 닫기
          </button>
        </div>
      </div>
    </aside>
  );
}
