import { DateTime } from "effect";

import type { ClassifiedCommit } from "../automation/classify.js";
import type { StoryFacts } from "../stories/stories.js";
import { at, classifiedCommit } from "./classified-commit.js";

const now = DateTime.makeUnsafe("2026-07-01T00:00:00Z");

export const storyFacts = (
  overrides: Partial<StoryFacts> = {},
): StoryFacts => ({
  commits: [],
  now,
  shallow: false,
  isCodePath: (path) => path.endsWith(".ts"),
  knowledge: { files: 10, truckFactor: { value: 3, people: [] } },
  ...overrides,
});

export const commitsAt = (
  times: ReadonlyArray<string>,
  overrides: Partial<ClassifiedCommit> = {},
): ReadonlyArray<ClassifiedCommit> =>
  times
    .map((time) => classifiedCommit({ time: at(time), ...overrides }))
    .toSorted((a, b) => b.time - a.time);
