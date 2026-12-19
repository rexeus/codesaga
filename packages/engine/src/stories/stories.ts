import type { DateTime } from "effect";

import type { ClassifiedCommit } from "../automation/classify.js";
import type { Report } from "../report/report.js";
import type { Story } from "../report/stories.js";
import type { TypeScriptDeepDive } from "../report/typescript-deep-dive.js";
import type { TrendInput } from "../typescript/trend-input.js";
import { historyEventStories } from "./history-events.js";
import { knowledgeStories } from "./knowledge-facts.js";
import { rhythmStories } from "./rhythm.js";
import { typescriptStories } from "./typescript-stories.js";
import { trendStories } from "./typescript-trend-stories.js";

const MAX_STORIES = 6;

const MAX_TYPESCRIPT_STORIES = 2;

const TYPESCRIPT_KINDS: ReadonlySet<Story["kind"]> = new Set([
  "focused-test",
  "strict-since",
  "type-trend",
  "complex-core",
  "core-territory",
  "module-era",
]);

const PRIORITY: ReadonlyArray<Story["kind"]> = [
  "truck-factor-alert",
  "focused-test",
  "orphaned-knowledge",
  "anniversary",
  "streak",
  "busiest-day",
  "newcomers",
  "strict-since",
  "type-trend",
  "complex-core",
  "core-territory",
  "module-era",
  "biggest-cleanup",
  "quiet-territory",
  "night-owls",
  "weekend",
  "rename-record",
];

export type StoryTerritory = {
  readonly path: string;
  readonly kind: "package" | "folder" | "other";
  readonly paths: ReadonlyArray<string>;
  readonly orphaned: boolean;
  readonly withoutActiveExpert: number;
  readonly lastChangeTime: number | undefined;
};

export type StoryFacts = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly now: DateTime.Utc;
  readonly shallow: boolean;
  readonly isCodePath: (path: string) => boolean;
  readonly knowledge: Pick<Report["knowledge"], "files" | "truckFactor">;
  readonly territories?: ReadonlyArray<StoryTerritory>;
  readonly typescript?: TypeScriptDeepDive | undefined;
  readonly trends?: TrendInput | undefined;
};

const rankOf = ({ kind }: Story): number => PRIORITY.indexOf(kind);

const withinTypeScriptCap = (
  ranked: ReadonlyArray<Story>,
): ReadonlyArray<Story> => {
  let typescript = 0;
  return ranked.filter(({ kind }) => {
    typescript += TYPESCRIPT_KINDS.has(kind) ? 1 : 0;
    return !TYPESCRIPT_KINDS.has(kind) || typescript <= MAX_TYPESCRIPT_STORIES;
  });
};

export const stories = (facts: StoryFacts): ReadonlyArray<Story> =>
  withinTypeScriptCap(
    [
      ...knowledgeStories(facts),
      ...historyEventStories(facts),
      ...rhythmStories(facts),
      ...typescriptStories(facts),
      ...trendStories(facts),
    ].toSorted((a, b) => rankOf(a) - rankOf(b)),
  ).slice(0, MAX_STORIES);
