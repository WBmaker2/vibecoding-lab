import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { vi } from "vitest";
import type { PublicAppRecord } from "@/lib/apps/types";
import { ArchivePage } from "./archive-page";

const sampleApps: PublicAppRecord[] = [
  {
    id: "talking-vocab-quiz",
    title: "Talking Vocab Quiz",
    summary: "영어 단어 퀴즈",
    url: "https://example.com/talking-vocab-quiz",
    tags: ["영어", "게임형", "형성평가"],
    thumbnailMode: "auto",
    thumbnailUrl: "",
    subject: "영어",
    grade: "초등 4학년",
    memo: "짧은 형성평가에 적합",
    createdAt: new Date("2026-04-05T00:00:00.000Z"),
    updatedAt: new Date("2026-04-05T00:00:00.000Z")
  },
  {
    id: "class-random-seat",
    title: "Class Random Seat",
    summary: "자리 배치 도구",
    url: "https://example.com/class-random-seat",
    tags: ["학급경영", "업무경감", "랜덤"],
    thumbnailMode: "auto",
    thumbnailUrl: "",
    subject: "창체",
    grade: "전학년",
    memo: "",
    createdAt: new Date("2026-04-05T00:00:00.000Z"),
    updatedAt: new Date("2026-04-05T00:00:00.000Z")
  }
];

const manyApps: PublicAppRecord[] = Array.from({ length: 30 }, (_, index) => ({
  ...sampleApps[0],
  id: `page-app-${index + 1}`,
  title: `Page App ${index + 1}`,
  createdAt: new Date(Date.UTC(2026, 0, index + 1))
}));

describe("ArchivePage", () => {
  it("defaults app sorting to newest registrations", () => {
    render(<ArchivePage initialApps={sampleApps} />);

    expect(screen.getByRole("combobox", { name: "앱 정렬" })).toHaveValue("created");
  });

  it("scrolls to the first app after changing pages", async () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "scrollIntoView"
    );
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView
    });

    try {
      render(<ArchivePage initialApps={manyApps} />);
      fireEvent.click(screen.getByRole("button", { name: "2페이지" }));

      await waitFor(() => {
        expect(
          screen.getByRole("region", { name: "앱 목록 2페이지" })
        ).toHaveFocus();
        expect(scrollIntoView).toHaveBeenCalledWith({
          behavior: "smooth",
          block: "start"
        });
      });
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(
          HTMLElement.prototype,
          "scrollIntoView",
          originalDescriptor
        );
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
      }
    }
  });

  it("shows active filter state and clears it from the results bar", () => {
    render(<ArchivePage initialApps={sampleApps} />);

    fireEvent.click(screen.getByRole("button", { name: "#영어" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "앱 검색" }), {
      target: { value: "형성평가" }
    });

    const activeFilters = screen.getByLabelText("활성 필터");

    expect(within(activeFilters).getByText("#영어")).toBeInTheDocument();
    expect(
      within(activeFilters).getByText('검색어 "형성평가"')
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /필터 초기화/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /필터 초기화/i }));

    expect(screen.queryByLabelText("활성 필터")).not.toBeInTheDocument();
  });

  it("keeps multiple representative tags selected and applies AND filtering", () => {
    render(<ArchivePage initialApps={sampleApps} />);

    const englishTag = screen.getByRole("button", { name: "#영어" });
    const adminTag = screen.getByRole("button", { name: "#업무경감" });

    fireEvent.click(englishTag);
    fireEvent.click(adminTag);

    expect(englishTag).toHaveAttribute("aria-pressed", "true");
    expect(adminTag).toHaveAttribute("aria-pressed", "true");

    const activeFilters = screen.getByLabelText("활성 필터");

    expect(within(activeFilters).getByText("#영어")).toBeInTheDocument();
    expect(within(activeFilters).getByText("#업무경감")).toBeInTheDocument();
    expect(screen.getByText("조건을 조금 바꾸면 더 잘 찾을 수 있습니다")).toBeInTheDocument();
  });

  it("exposes the class filter panel as a keyboard-scrollable region", () => {
    render(<ArchivePage initialApps={sampleApps} />);

    const filterPanel = screen.getByRole("complementary", {
      name: "수업 조건으로 찾기"
    });

    expect(filterPanel).toHaveAttribute("tabindex", "0");
  });

  it("removes a single active filter chip without clearing others", () => {
    render(<ArchivePage initialApps={sampleApps} />);

    fireEvent.click(screen.getByRole("button", { name: "#영어" }));
    fireEvent.click(screen.getByRole("button", { name: "#게임형" }));

    expect(screen.getByLabelText("활성 필터")).toHaveTextContent("#영어");
    expect(screen.getByLabelText("활성 필터")).toHaveTextContent("#게임형");

    fireEvent.click(screen.getByRole("button", { name: "#영어 조건 제거" }));

    expect(screen.queryByRole("button", { name: "#영어 조건 제거" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "#게임형 조건 제거" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "#영어" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("interprets grade and subject words in the search query as structured filters", () => {
    const date = new Date("2026-04-05T00:00:00.000Z");
    const queryApps: PublicAppRecord[] = [
      {
        ...sampleApps[0],
        id: "science-upper",
        title: "과학 탐구",
        summary: "초등 과학 실험",
        url: "https://example.com/science-upper",
        tags: ["과학", "실험"],
        subjects: ["과학"],
        gradeBands: ["5-6"],
        createdAt: date,
        updatedAt: date
      },
      {
        ...sampleApps[0],
        id: "math-upper",
        title: "수학 탐구",
        summary: "초등 수학",
        url: "https://example.com/math-upper",
        tags: ["수학"],
        subjects: ["수학"],
        gradeBands: ["5-6"],
        createdAt: date,
        updatedAt: date
      },
      {
        ...sampleApps[0],
        id: "science-lower",
        title: "저학년 과학",
        summary: "초등 과학 놀이",
        url: "https://example.com/science-lower",
        tags: ["과학"],
        subjects: ["과학"],
        gradeBands: ["1-2"],
        createdAt: date,
        updatedAt: date
      }
    ];

    render(<ArchivePage initialApps={queryApps} />);

    fireEvent.change(screen.getByRole("searchbox", { name: "앱 검색" }), {
      target: { value: "과학 5학년" }
    });

    expect(screen.getByLabelText("활성 필터")).toHaveTextContent("검색 해석 · 교과 과학");
    expect(screen.getByLabelText("활성 필터")).toHaveTextContent("검색 해석 · 초등 5~6학년");
    expect(screen.getByRole("region", { name: "앱 목록 1페이지" })).toHaveTextContent(
      "과학 탐구"
    );
    expect(
      screen.getByRole("region", { name: "앱 목록 1페이지" })
    ).not.toHaveTextContent("저학년 과학");

    fireEvent.click(
      screen.getByRole("button", { name: "검색 해석 · 교과 과학 조건 제거" })
    );

    expect(screen.getByRole("searchbox", { name: "앱 검색" })).toHaveValue("5학년");
    expect(screen.getByRole("region", { name: "앱 목록 1페이지" })).toHaveTextContent(
      "수학 탐구"
    );
  });

  it("opens the mobile filter panel as a modal and restores focus on close", async () => {
    render(<ArchivePage initialApps={sampleApps} />);

    const trigger = screen.getByRole("button", { name: "분류 필터 열기" });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", {
      name: "수업 조건으로 찾기"
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    const closeButton = screen.getByRole("button", { name: "필터 패널 닫기" });
    expect(closeButton).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");

    const backwardTab = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "Tab",
      shiftKey: true
    });
    fireEvent(document, backwardTab);
    expect(backwardTab.defaultPrevented).toBe(true);
    expect(closeButton).not.toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("switches to the compact list view and stores the preference", () => {
    window.localStorage.clear();
    render(<ArchivePage initialApps={sampleApps} />);

    fireEvent.click(screen.getByRole("button", { name: "목록 보기" }));

    const list = screen.getByRole("region", { name: "앱 목록 1페이지" });
    expect(list).toHaveClass("app-list");
    expect(list).toHaveTextContent("Talking Vocab Quiz");
    expect(window.localStorage.getItem("hvc-archive-view")).toBe("list");
    window.localStorage.clear();
  });
});
