import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import {
  AdminLibraryControls
} from "./admin-library-controls";
import { AdminLibraryPagination } from "./admin-library-pagination";

function noop() {}

const subjects = ["과학", "수학"];

function renderControls() {
  return render(
    <AdminLibraryControls
      onQueryChange={noop}
      onSortChange={noop}
      onStatusChange={noop}
      onSubjectChange={noop}
      pendingCount={3}
      query=""
      sort="updated"
      status="all"
      subject="all"
      subjects={subjects}
      totalCount={10}
    />
  );
}

describe("AdminLibraryControls", () => {
  it("shows accurate total, pending, and synced counts", () => {
    renderControls();

    expect(screen.getByRole("option", { name: "전체 (10)" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "공개 반영 대기 (3)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "공개 반영 완료 (7)" })
    ).toBeInTheDocument();
  });
});

describe("AdminLibraryPagination", () => {
  it("jumps directly to a chosen page", () => {
    const onPageChange = vi.fn();
    render(
      <AdminLibraryPagination
        currentPage={1}
        onPageChange={onPageChange}
        totalPages={12}
      />
    );

    fireEvent.change(
      screen.getByRole("combobox", { name: "관리자 앱 목록 페이지 선택" }),
      { target: { value: "9" } }
    );

    expect(onPageChange).toHaveBeenCalledWith(9);
  });
});
