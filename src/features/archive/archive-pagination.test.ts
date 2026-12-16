import { describe, expect, it } from "vitest";
import { getPaginationItems } from "./archive-pagination";

describe("getPaginationItems", () => {
  it("shows every page when there are seven or fewer", () => {
    expect(getPaginationItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("collapses long ranges around the current page", () => {
    expect(getPaginationItems(1, 9)).toEqual([1, 2, 3, 4, "ellipsis-end", 9]);
    expect(getPaginationItems(5, 9)).toEqual([
      1,
      "ellipsis-start",
      4,
      5,
      6,
      "ellipsis-end",
      9
    ]);
    expect(getPaginationItems(9, 9)).toEqual([1, "ellipsis-start", 6, 7, 8, 9]);
  });
});
