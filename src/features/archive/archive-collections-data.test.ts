import { describe, expect, it } from "vitest";
import type { PublicAppRecord } from "@/lib/apps/types";
import {
  getArchiveCollection,
  getCollectionCounts,
  getCollectionFilterQuery
} from "./archive-collections-data";

function makeApp(
  id: string,
  overrides: Partial<PublicAppRecord>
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
    createdAt: date,
    updatedAt: date,
    ...overrides
  };
}

describe("archive collections data", () => {
  it("counts apps for each curated collection using structured filters", () => {
    const apps = [
      makeApp("science-upper", {
        subjects: ["과학"],
        gradeBands: ["5-6"],
        audience: "student"
      }),
      makeApp("teacher-tool", {
        subjects: ["공통"],
        audience: "teacher",
        interactionType: "utility"
      }),
      makeApp("math-lower", {
        subjects: ["수학"],
        gradeBands: ["1-2"],
        interactionType: "practice"
      })
    ];
    const counts = getCollectionCounts(apps);

    expect(counts["science-upper-elementary"]).toBe(1);
    expect(counts["teacher-workflow"]).toBe(1);
    expect(counts["lower-elementary"]).toBe(1);
  });

  it("builds a shareable home filter link for a collection", () => {
    const collection = getArchiveCollection("teacher-workflow");

    expect(collection).toBeDefined();
    expect(getCollectionFilterQuery(collection!)).toBe(
      "/?audience=teacher&collection=teacher-workflow"
    );
  });
});
