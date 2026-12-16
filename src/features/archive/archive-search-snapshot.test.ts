import { describe, expect, it } from "vitest";
import { interpretArchiveQuery } from "./archive-query-interpretation";
import { getArchiveFilterOptions } from "./archive-filter-options";
import { listStaticPublicApps } from "@/lib/apps/static-public-apps";
import { filterApps, matchesAppFilters, sortApps } from "@/lib/search/filter-apps";

describe("archive search on the public snapshot", () => {
  it("matches the structured preset result for the placeholder query 과학 5학년", () => {
    const apps = listStaticPublicApps();
    const subjects = getArchiveFilterOptions(apps).subjects.map(
      (option) => option.value
    );
    const interpreted = interpretArchiveQuery("과학 5학년", subjects);
    const explicit = {
      audience: "all" as const,
      gradeBands: [],
      interactionTypes: [],
      subjects: []
    };
    const fromQuery = sortApps(
      filterApps(apps, interpreted.freeText, [], explicit).filter((app) =>
        matchesAppFilters(app, interpreted.filters)
      ),
      "created"
    ).map((app) => app.id);
    const fromPreset = sortApps(
      filterApps(apps, "", [], {
        subjects: ["과학"],
        gradeBands: ["5-6"]
      }),
      "created"
    ).map((app) => app.id);

    expect(fromQuery.length).toBeGreaterThan(1);
    expect(fromQuery).toEqual(fromPreset);
  });

  it("does not return the whole archive for a URL word like github", () => {
    const apps = listStaticPublicApps();

    expect(filterApps(apps, "github", []).length).toBeLessThan(apps.length / 4);
  });
});
