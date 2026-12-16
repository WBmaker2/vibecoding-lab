import type {
  AppAudience,
  AppInteractionType,
  GradeBand
} from "@/lib/apps/metadata";
import type { PublicAppRecord } from "@/lib/apps/types";
import { filterApps, type AppFilters } from "@/lib/search/filter-apps";

export interface ArchiveCollectionPreset {
  audience?: AppAudience;
  description: string;
  gradeBands?: GradeBand[];
  id: string;
  interactionTypes?: AppInteractionType[];
  label: string;
  subjects?: string[];
}

export const ARCHIVE_COLLECTIONS: ArchiveCollectionPreset[] = [
  {
    id: "science-upper-elementary",
    label: "초등 5~6학년 과학",
    description: "초등 고학년 과학 탐구·실험·시뮬레이션을 한곳에서 봅니다.",
    subjects: ["과학"],
    gradeBands: ["5-6"]
  },
  {
    id: "math-middle-elementary",
    label: "초등 3~4학년 수학",
    description: "초등 중학년 수학 개념·연습·시각화 앱을 모았습니다.",
    subjects: ["수학"],
    gradeBands: ["3-4"]
  },
  {
    id: "teacher-workflow",
    label: "교사 업무 도구",
    description: "학급 운영, 기록, 변환처럼 수업 준비를 줄여 주는 도구입니다.",
    audience: "teacher"
  },
  {
    id: "active-classroom",
    label: "활동형 수업",
    description: "시뮬레이션·협업·창작 활동으로 수업을 구성할 때 참고합니다.",
    interactionTypes: ["simulation", "collaboration", "creation"]
  },
  {
    id: "secondary-science",
    label: "중·고등 과학",
    description: "중학교와 고등학교 과학 수업에 맞춘 탐구·시뮬레이션 앱입니다.",
    subjects: ["과학"],
    gradeBands: ["secondary"]
  },
  {
    id: "lower-elementary",
    label: "초등 1~2학년 수업",
    description: "저학년 수업에 바로 활용할 수 있는 앱을 모았습니다.",
    gradeBands: ["1-2"]
  }
];

export function getArchiveCollection(
  id: string | null | undefined
): ArchiveCollectionPreset | undefined {
  return ARCHIVE_COLLECTIONS.find((collection) => collection.id === id);
}

export function getCollectionFilters(
  collection: ArchiveCollectionPreset
): AppFilters {
  return {
    audience: collection.audience ?? "all",
    gradeBands: collection.gradeBands,
    interactionTypes: collection.interactionTypes,
    subjects: collection.subjects
  };
}

export function getCollectionApps<T extends PublicAppRecord>(
  apps: readonly T[],
  collection: ArchiveCollectionPreset
): T[] {
  return filterApps(
    [...apps],
    "",
    [],
    getCollectionFilters(collection)
  );
}

export function getCollectionCounts(
  apps: readonly PublicAppRecord[]
): Record<string, number> {
  return Object.fromEntries(
    ARCHIVE_COLLECTIONS.map((collection) => [
      collection.id,
      getCollectionApps(apps, collection).length
    ])
  );
}

export function getCollectionFilterQuery(
  collection: ArchiveCollectionPreset
): string {
  const params = new URLSearchParams();
  collection.subjects?.forEach((subject) => params.append("subject", subject));
  collection.gradeBands?.forEach((grade) => params.append("grade", grade));
  collection.interactionTypes?.forEach((type) =>
    params.append("interaction", type)
  );
  if (collection.audience) params.set("audience", collection.audience);
  params.set("collection", collection.id);
  return `/?${params.toString()}`;
}
