import { describe, expect, it } from "vitest";
import {
  interpretArchiveQuery,
  removeQueryTokens
} from "./archive-query-interpretation";

const subjects = ["과학", "수학", "국어", "영어"];

describe("interpretArchiveQuery", () => {
  it("turns a grade and subject query into structured filters", () => {
    const result = interpretArchiveQuery("과학 5학년", subjects);

    expect(result.freeText).toBe("");
    expect(result.filters).toMatchObject({
      subjects: ["과학"],
      gradeBands: ["5-6"]
    });
    expect(result.chips.map((chip) => chip.label)).toEqual([
      "검색 해석 · 교과 과학",
      "검색 해석 · 초등 5~6학년"
    ]);
  });

  it("keeps elementary as a modifier when a specific grade is also present", () => {
    const result = interpretArchiveQuery("초등 5학년 과학", subjects);

    expect(result.filters?.gradeBands).toEqual(["5-6"]);
    expect(result.freeText).toBe("");
  });

  it("maps broad elementary and secondary tokens to grade bands", () => {
    expect(interpretArchiveQuery("초등", subjects).filters?.gradeBands).toEqual([
      "1-2",
      "3-4",
      "5-6",
      "all"
    ]);
    expect(interpretArchiveQuery("중등 과학", subjects).filters?.gradeBands).toEqual([
      "secondary"
    ]);
  });

  it("keeps unrecognized words as free text", () => {
    const result = interpretArchiveQuery("github 탐구", subjects);

    expect(result.freeText).toBe("github 탐구");
    expect(result.filters).toBeUndefined();
    expect(result.chips).toEqual([]);
  });

  it("removes only the tokens belonging to a removed chip", () => {
    expect(removeQueryTokens("과학 5학년 탐구", ["과학"])).toBe("5학년 탐구");
    expect(removeQueryTokens("초등 5학년 과학", ["5학년", "초등"])).toBe("과학");
  });
});
