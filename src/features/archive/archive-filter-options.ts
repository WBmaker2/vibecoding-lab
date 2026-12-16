import {
  APP_AUDIENCES,
  GRADE_BANDS,
  INTERACTION_TYPES,
  type AppAudience,
  type AppInteractionType,
  type GradeBand
} from "@/lib/apps/metadata";
import type { PublicAppRecord } from "@/lib/apps/types";
import {
  getAppSearchMetadata,
  matchesActiveTags,
  matchesAppFilters,
  matchesTextQuery,
  type AppFilters
} from "@/lib/search/filter-apps";

export const AUDIENCE_LABELS: Record<AppAudience | "all", string> = {
  all: "전체 대상",
  student: "학생 수업용",
  teacher: "교사 업무·도구",
  mixed: "학생·교사 함께"
};

export const GRADE_BAND_LABELS: Record<GradeBand, string> = {
  "1-2": "초등 1~2학년",
  "3-4": "초등 3~4학년",
  "5-6": "초등 5~6학년",
  all: "초등 전 학년",
  teacher: "교사용",
  secondary: "중·고등"
};

export const INTERACTION_LABELS: Record<AppInteractionType, string> = {
  practice: "연습·문제 해결",
  simulation: "시뮬레이션",
  collaboration: "협업·토론",
  creation: "창작·제작",
  management: "기록·관리",
  reference: "자료 탐색",
  utility: "변환·도구"
};

export interface ArchiveFilterOptions {
  subjects: Array<{ value: string; count: number }>;
  gradeBands: Array<{ value: GradeBand; count: number }>;
  interactionTypes: Array<{ value: AppInteractionType; count: number }>;
  audiences: Array<{ value: AppAudience | "all"; count: number }>;
}

export interface ArchiveFilterCountContext {
  activeTags: string[];
  filters: AppFilters;
  interpretedFilters?: AppFilters;
  query: string;
}

type FilterFacet = "audience" | "subjects" | "gradeBands" | "interactionTypes";

const ELEMENTARY_GRADE_BANDS = new Set<GradeBand>(["1-2", "3-4", "5-6"]);

function matchesGradeBand(gradeBands: GradeBand[], value: GradeBand) {
  return (
    gradeBands.includes(value) ||
    (ELEMENTARY_GRADE_BANDS.has(value) && gradeBands.includes("all"))
  );
}

function withoutFacet(filters: AppFilters, facet: FilterFacet): AppFilters {
  return {
    audience: facet === "audience" ? undefined : filters.audience,
    gradeBands: facet === "gradeBands" ? undefined : filters.gradeBands,
    interactionTypes:
      facet === "interactionTypes" ? undefined : filters.interactionTypes,
    subjects: facet === "subjects" ? undefined : filters.subjects
  };
}

function matchesCommonContext(
  app: PublicAppRecord,
  context: ArchiveFilterCountContext | undefined,
  excludedFacet?: FilterFacet
) {
  if (!context) return true;
  if (!matchesTextQuery(app, context.query)) return false;
  if (!matchesActiveTags(app, context.activeTags)) return false;
  if (!matchesAppFilters(app, context.interpretedFilters)) return false;
  return matchesAppFilters(
    app,
    excludedFacet ? withoutFacet(context.filters, excludedFacet) : context.filters
  );
}

export function getArchiveFilterOptions(
  apps: PublicAppRecord[],
  context?: ArchiveFilterCountContext
): ArchiveFilterOptions {
  const metadata = apps.map((app) => getAppSearchMetadata(app));
  const allSubjects = [...new Set(metadata.flatMap((item) => item.subjects))].sort(
    (left, right) => left.localeCompare(right, "ko")
  );
  const gradeValuesWithData = GRADE_BANDS.filter((value) =>
    metadata.some((item) => matchesGradeBand(item.gradeBands, value))
  );
  const interactionValuesWithData = INTERACTION_TYPES.filter((value) =>
    metadata.some((item) => item.interactionType === value)
  );
  const audienceValuesWithData = APP_AUDIENCES.filter((value) =>
    metadata.some((item) => item.audience === value)
  );

  const audienceBase = apps.filter((app) =>
    matchesCommonContext(app, context, "audience")
  );
  const subjectBase = apps.filter((app) =>
    matchesCommonContext(app, context, "subjects")
  );
  const gradeBase = apps.filter((app) =>
    matchesCommonContext(app, context, "gradeBands")
  );
  const interactionBase = apps.filter((app) =>
    matchesCommonContext(app, context, "interactionTypes")
  );

  return {
    subjects: allSubjects.map((value) => ({
      value,
      count: subjectBase.filter((app) =>
        matchesAppFilters(app, { subjects: [value] })
      ).length
    })),
    gradeBands: gradeValuesWithData.map((value) => ({
      value,
      count: gradeBase.filter((app) => {
        const bands = getAppSearchMetadata(app).gradeBands;
        return matchesGradeBand(bands, value);
      }).length
    })),
    interactionTypes: interactionValuesWithData.map((value) => ({
      value,
      count: interactionBase.filter((app) =>
        matchesAppFilters(app, { interactionTypes: [value] })
      ).length
    })),
    audiences: [
      { value: "all" as const, count: audienceBase.length },
      ...audienceValuesWithData.map((value) => ({
        value,
        count: audienceBase.filter((app) => getAppSearchMetadata(app).audience === value)
          .length
      }))
    ]
  };
}
