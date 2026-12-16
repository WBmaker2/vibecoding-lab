import { describe, expect, it } from "vitest";
import type { PublicAppRecord } from "@/lib/apps/types";
import { getArchiveFilterOptions } from "./archive-filter-options";

function makeApp(
  id: string,
  grade: string,
  gradeBands?: PublicAppRecord["gradeBands"]
): PublicAppRecord {
  const date = new Date("2026-04-05T00:00:00.000Z");
  return {
    id,
    title: id,
    summary: "수업 앱",
    url: `https://example.com/${id}`,
    tags: ["수업"],
    thumbnailMode: "placeholder",
    thumbnailUrl: null,
    grade,
    gradeBands,
    createdAt: date,
    updatedAt: date
  };
}

describe("archive filter options", () => {
  it("counts an all-elementary app in each elementary grade filter", () => {
    const options = getArchiveFilterOptions([
      makeApp("all", "전학년", ["all"]),
      makeApp("upper", "초등 5학년", ["5-6"])
    ]);

    expect(options.gradeBands).toEqual(
      expect.arrayContaining([
        { value: "1-2", count: 1 },
        { value: "3-4", count: 1 },
        { value: "5-6", count: 2 },
        { value: "all", count: 1 }
      ])
    );
  });

  it("recalculates facet counts against the other active conditions", () => {
    const date = new Date("2026-04-05T00:00:00.000Z");
    const baseApps: PublicAppRecord[] = [
      {
        ...makeApp("science-upper", "초등 5학년", ["5-6"]),
        subjects: ["과학"],
        interactionType: "simulation"
      },
      {
        ...makeApp("math-upper", "초등 5학년", ["5-6"]),
        subjects: ["수학"],
        interactionType: "practice"
      },
      {
        ...makeApp("science-lower", "초등 1학년", ["1-2"]),
        subjects: ["과학"],
        interactionType: "simulation"
      }
    ];
    const apps = baseApps.map((app, index) => ({
      ...app,
      createdAt: date,
      updatedAt: date,
      id: `app-${index}`
    }));

    const options = getArchiveFilterOptions(apps, {
      activeTags: [],
      filters: { gradeBands: ["5-6"] },
      query: ""
    });

    expect(options.subjects).toEqual([
      { value: "과학", count: 1 },
      { value: "수학", count: 1 }
    ]);
    expect(options.gradeBands).toEqual(
      expect.arrayContaining([
        { value: "1-2", count: 1 },
        { value: "5-6", count: 2 }
      ])
    );
    expect(options.interactionTypes).toEqual(
      expect.arrayContaining([
        { value: "simulation", count: 1 },
        { value: "practice", count: 1 }
      ])
    );
  });
});
