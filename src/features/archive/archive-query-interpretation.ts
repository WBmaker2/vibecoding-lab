import {
  normalizeSubjectLabel,
  type AppAudience,
  type AppInteractionType,
  type GradeBand
} from "@/lib/apps/metadata";
import type { AppFilters } from "@/lib/search/filter-apps";
import {
  AUDIENCE_LABELS,
  GRADE_BAND_LABELS,
  INTERACTION_LABELS
} from "./archive-filter-options";

export type InterpretedQueryField =
  | "subject"
  | "grade"
  | "audience"
  | "interaction";

export interface InterpretedQueryChip {
  field: InterpretedQueryField;
  id: string;
  label: string;
  tokens: string[];
  value: string;
}

export interface InterpretedArchiveQuery {
  chips: InterpretedQueryChip[];
  filters: AppFilters | undefined;
  freeText: string;
  tokens: string[];
}

const ELEMENTARY_BANDS: GradeBand[] = ["1-2", "3-4", "5-6", "all"];

const INTERACTION_TOKEN_ALIASES: Record<string, AppInteractionType> = {
  시뮬레이션: "simulation",
  협업: "collaboration",
  토론: "collaboration",
  창작: "creation",
  제작: "creation",
  "기록·관리": "management",
  "자료탐색": "reference",
  변환: "utility"
};

const AUDIENCE_TOKEN_ALIASES: Record<string, AppAudience> = {
  교사용: "teacher",
  학생용: "student"
};

function parseGradeBands(normalizedToken: string): GradeBand[] | null {
  const single = normalizedToken.match(/^(?:초등)?([1-6])학년$/u);
  if (single) {
    const grade = Number(single[1]);
    if (grade <= 2) return ["1-2"];
    if (grade <= 4) return ["3-4"];
    return ["5-6"];
  }

  const range = normalizedToken.match(/^([1-6])[~-]([1-6])학년$/u);
  if (range) {
    const start = Number(range[1]);
    const end = Number(range[2]);
    const bands: GradeBand[] = [];
    if (start <= 2 && end >= 1) bands.push("1-2");
    if (start <= 4 && end >= 3) bands.push("3-4");
    if (start <= 6 && end >= 5) bands.push("5-6");
    return bands.length > 0 ? bands : null;
  }

  if (
    /^(?:중등|중학교|중학생|중학|중·고등|중고등|고등|고등학교|고등학생)$/u.test(
      normalizedToken
    )
  ) {
    return ["secondary"];
  }

  return null;
}

function addUnique<T>(target: T[], values: readonly T[]) {
  for (const value of values) {
    if (!target.includes(value)) target.push(value);
  }
}

export function interpretArchiveQuery(
  query: string,
  validSubjects: readonly string[]
): InterpretedArchiveQuery {
  const rawTokens = query.trim().split(/\s+/u).filter(Boolean);
  const normalizedSubjects = new Set(validSubjects.map(normalizeSubjectLabel));
  const freeTokens: string[] = [];
  const subjects: string[] = [];
  const gradeBands: GradeBand[] = [];
  const interactionTypes: AppInteractionType[] = [];
  const subjectTokens = new Map<string, string[]>();
  const gradeTokens = new Map<GradeBand, string[]>();
  const interactionTokens = new Map<AppInteractionType, string[]>();
  const elementaryModifierTokens: string[] = [];
  let audience: AppAudience | undefined;
  let audienceTokens: string[] | null = null;
  const chips: InterpretedQueryChip[] = [];

  for (const rawToken of rawTokens) {
    const normalized = rawToken.replace(/^#/u, "").replace(/[.,]/gu, "").toLocaleLowerCase("ko");

    if (/^(?:초등|초등학교|초등학생)$/u.test(normalized)) {
      elementaryModifierTokens.push(rawToken);
      continue;
    }

    const grades = parseGradeBands(normalized);
    if (grades) {
      addUnique(gradeBands, grades);
      for (const grade of grades) {
        gradeTokens.set(grade, [...(gradeTokens.get(grade) ?? []), rawToken]);
      }
      continue;
    }

    const subject = normalizeSubjectLabel(rawToken.replace(/^#/u, "").replace(/[.,]/gu, ""));
    if (normalizedSubjects.has(subject)) {
      addUnique(subjects, [subject]);
      subjectTokens.set(subject, [...(subjectTokens.get(subject) ?? []), rawToken]);
      continue;
    }

    if (!audience && AUDIENCE_TOKEN_ALIASES[normalized]) {
      audience = AUDIENCE_TOKEN_ALIASES[normalized];
      audienceTokens = [rawToken];
      continue;
    }

    if (INTERACTION_TOKEN_ALIASES[normalized]) {
      const interaction = INTERACTION_TOKEN_ALIASES[normalized];
      addUnique(interactionTypes, [interaction]);
      interactionTokens.set(interaction, [
        ...(interactionTokens.get(interaction) ?? []),
        rawToken
      ]);
      continue;
    }

    freeTokens.push(rawToken);
  }

  if (elementaryModifierTokens.length > 0) {
    const targetBands =
      gradeBands.length === 0
        ? ELEMENTARY_BANDS
        : gradeBands.includes("secondary")
          ? []
          : [...gradeBands];
    addUnique(gradeBands, targetBands);
    for (const grade of targetBands) {
      gradeTokens.set(grade, [
        ...(gradeTokens.get(grade) ?? []),
        ...elementaryModifierTokens
      ]);
    }
  }

  for (const subject of subjects) {
    chips.push({
      field: "subject",
      id: `interpreted:subject:${subject}`,
      label: `검색 해석 · 교과 ${subject}`,
      tokens: subjectTokens.get(subject) ?? [],
      value: subject
    });
  }

  for (const grade of gradeBands) {
    chips.push({
      field: "grade",
      id: `interpreted:grade:${grade}`,
      label: `검색 해석 · ${GRADE_BAND_LABELS[grade]}`,
      tokens: gradeTokens.get(grade) ?? [],
      value: grade
    });
  }

  if (audience) {
    chips.push({
      field: "audience",
      id: `interpreted:audience:${audience}`,
      label: `검색 해석 · ${AUDIENCE_LABELS[audience]}`,
      tokens: audienceTokens ?? [],
      value: audience
    });
  }

  for (const interaction of interactionTypes) {
    chips.push({
      field: "interaction",
      id: `interpreted:interaction:${interaction}`,
      label: `검색 해석 · ${INTERACTION_LABELS[interaction]}`,
      tokens: interactionTokens.get(interaction) ?? [],
      value: interaction
    });
  }

  const filters: AppFilters = {};
  if (subjects.length > 0) filters.subjects = subjects;
  if (gradeBands.length > 0) filters.gradeBands = gradeBands;
  if (interactionTypes.length > 0) filters.interactionTypes = interactionTypes;
  if (audience) filters.audience = audience;
  const hasFilters = Object.keys(filters).length > 0;

  return {
    chips,
    filters: hasFilters ? filters : undefined,
    freeText: freeTokens.join(" "),
    tokens: freeTokens
  };
}

export function removeQueryTokens(query: string, tokens: readonly string[]): string {
  const remaining = query.trim().split(/\s+/u).filter(Boolean);
  for (const token of tokens) {
    const index = remaining.indexOf(token);
    if (index >= 0) remaining.splice(index, 1);
  }
  return remaining.join(" ");
}
