"use client";

import { useEffect, useRef, useState } from "react";

export const UPDATE_HISTORY = [
  {
    date: "2026-12-17",
    kind: "개선",
    detail:
      "빠른 수업 모음의 이름을 학년 중심으로 정리하고, 각 모음이 해당 학년의 모든 교과 앱을 보여 주도록 연결을 수정했습니다."
  },
  {
    date: "2026-12-16",
    kind: "개선",
    detail:
      "앱이 200개를 넘어서는 규모에 맞춰 필터 건수를 실시간으로 계산하고, 조건 칩을 하나씩 제거하거나 모바일 필터를 편하게 열고 닫을 수 있게 개선했습니다."
  },
  {
    date: "2026-12-16",
    kind: "개선",
    detail:
      "검색어의 학년·교과를 수업 조건으로 해석하고, 카드·목록 보기 전환과 빠른 페이지 이동, 수업 모음 페이지를 추가했습니다."
  },
  {
    date: "2026-09-24",
    kind: "개선",
    detail:
      "페이지를 바꾸면 새 앱 목록의 시작 부분으로 자동 이동하도록 개선했습니다."
  },
  {
    date: "2026-09-23",
    kind: "개선",
    detail:
      "공개 앱 목록의 기본 정렬을 최근 등록으로 바꾸고, 수업 조건 필터를 독립 스크롤로 사용할 수 있도록 개선했습니다."
  },
  {
    date: "2026-09-07",
    kind: "개선",
    detail:
      "앱이 100개를 넘어도 과목·학년군·대상·활동 방식으로 찾고, 수업 모음·보관함·최근 사용을 이어가도록 공개 탐색과 관리자 일괄 편집을 개편했습니다."
  },
  {
    date: "2026-08-20",
    kind: "개선",
    detail:
      "GEO 기준선 감사, 사이트 엔터티 구조화 데이터, 앱 상세의 사실 요약 영역을 추가했습니다."
  },
  {
    date: "2026-08-20",
    kind: "개선",
    detail:
      "검색엔진용 사이트맵과 앱 상세 페이지, 구조화 데이터를 추가했습니다."
  },
  {
    date: "2026-08-09",
    kind: "개선",
    detail:
      "관리자 영구 저장소를 Turso로 옮길 수 있도록 이관 도구, 원본 대조, Postgres 롤백 경로를 추가했습니다."
  },
  {
    date: "2026-08-09",
    kind: "개선",
    detail:
      "관리자 DB 한도 초과 시 서버 오류 대신 읽기 전용 스냅샷 안내 화면을 표시하도록 개선했습니다."
  },
  {
    date: "2026-07-23",
    kind: "개선",
    detail:
      "관리자 동기화가 운영 main 브랜치에서 최신 앱 목록과 썸네일을 다시 만들도록 복구했습니다."
  },
  {
    date: "2026-04-04",
    kind: "개발",
    detail: "교실용 웹앱을 모아 찾고 열 수 있는 공개 아카이브를 시작했습니다."
  },
  {
    date: "2026-05-11",
    kind: "개선",
    detail: "공개 목록과 썸네일을 정적 자산으로 전환해 Vercel 사용량을 줄였습니다."
  },
  {
    date: "2026-07-12",
    kind: "개선",
    detail:
      "관리자 보안, 무변경 동기화, 상태 표시, 테스트와 모바일 탐색 화면을 개선했습니다."
  }
] as const;

const DIALOG_TITLE = "Hong's Vibe Coding Lab 업데이트 내역";
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]'
].join(", ");

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(
    (element) =>
      !element.hasAttribute("hidden") &&
      element.getAttribute("aria-hidden") !== "true"
  );
}

export function UpdateHistory() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusableElements = getFocusableElements(dialogRef.current);

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const firstFocusable = focusableElements[0];
      const lastFocusable = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;
      const focusIsOutsideDialog = !dialogRef.current.contains(activeElement);

      if (focusIsOutsideDialog) {
        event.preventDefault();
        (event.shiftKey ? lastFocusable : firstFocusable).focus();
        return;
      }

      if (event.shiftKey && activeElement === firstFocusable) {
        event.preventDefault();
        lastFocusable.focus();
      } else if (!event.shiftKey && activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  function closeDialog() {
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        className="update-history-button"
        onClick={() => setIsOpen(true)}
        ref={triggerRef}
        type="button"
      >
        업데이트 내역
      </button>

      {isOpen ? (
        <div className="update-history-backdrop">
          <div
            aria-labelledby="update-history-title"
            aria-modal="true"
            className="update-history-dialog"
            ref={dialogRef}
            role="dialog"
            tabIndex={-1}
          >
            <div className="update-history-dialog-header">
              <h2 id="update-history-title">{DIALOG_TITLE}</h2>
              <button
                aria-label="닫기"
                className="update-history-close"
                onClick={closeDialog}
                ref={closeRef}
                type="button"
              >
                닫기
              </button>
            </div>

            <ol className="update-history-list">
              {UPDATE_HISTORY.map((entry, index) => (
                <li key={`${entry.date}-${index}`}>
                  <div className="update-history-entry-meta">
                    <time dateTime={entry.date}>{entry.date}</time>
                    <span>{entry.kind}</span>
                  </div>
                  <p>{entry.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </>
  );
}
