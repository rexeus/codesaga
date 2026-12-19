import { DateTime } from "effect";

import { achievements } from "../achievements/achievements.js";
import type { AchievementFacts } from "../achievements/achievements.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import type { Achievement } from "../report/achievements.js";
import { at, classifiedCommit } from "./classified-commit.js";

const now = DateTime.makeUnsafe("2026-07-01T00:00:00Z");

export const achievementFacts = (
  overrides: Partial<AchievementFacts> = {},
): AchievementFacts => ({
  commits: [],
  now,
  shallow: false,
  isCodePath: () => true,
  stats: {
    files: 10,
    tests: { files: 0, lines: 0 },
    languages: [{ name: "TypeScript", files: 10, lines: 100 }],
  },
  truckFactor: 0,
  ...overrides,
});

export const commitsEvery = (
  start: string,
  stepMs: number,
  count: number,
  overrides: (index: number) => Partial<ClassifiedCommit> = () => ({}),
): ReadonlyArray<ClassifiedCommit> =>
  Array.from({ length: count }, (_, index) =>
    classifiedCommit({
      time: at(start) + (index * stepMs) / 1000,
      ...overrides(index),
    }),
  ).toReversed();

export const achievementOf = (
  kind: Achievement["kind"],
  overrides: Partial<AchievementFacts> = {},
): Achievement | undefined =>
  achievements(achievementFacts(overrides)).find(
    (entry) => entry.kind === kind,
  );

export const changing = (
  time: string,
  files: Readonly<Record<string, readonly [number, number]>>,
  subject = "",
): ClassifiedCommit =>
  classifiedCommit({
    time: at(time),
    subject,
    changes: Object.entries(files).map(([path, [added, deleted]]) => ({
      path,
      added,
      deleted,
    })),
  });
