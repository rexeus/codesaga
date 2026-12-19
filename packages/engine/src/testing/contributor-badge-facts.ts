import { DateTime } from "effect";

import type { ClassifiedCommit } from "../automation/classify.js";
import type { ContributorBadgeFacts } from "../badges/contributor-badge-facts.js";
import { contributorBadges } from "../badges/contributor-badges.js";
import { at, classifiedCommit } from "./classified-commit.js";

export const badgeNow = DateTime.makeUnsafe("2026-07-01T00:00:00Z");

export const ada = "ada@example.com";

export const daysAgo = (days: number): number =>
  at("2026-07-01T00:00:00Z") - days * 86_400;

export const commit = (
  time: number,
  paths: ReadonlyArray<string> = ["src/a.ts"],
  deleted = 0,
  overrides: Partial<ClassifiedCommit> = {},
): ClassifiedCommit =>
  classifiedCommit({
    time,
    changes: paths.map((path) => ({ path, added: 1, deleted })),
    ...overrides,
  });

export const old = (
  count: number,
  paths?: ReadonlyArray<string>,
): ReadonlyArray<ClassifiedCommit> =>
  Array.from({ length: count }, (_, i) => commit(daysAgo(400 + i), paths));

export const badgeFacts = (
  commits: ReadonlyArray<ClassifiedCommit>,
  overrides: Partial<ContributorBadgeFacts> = {},
): ContributorBadgeFacts => ({
  commits: commits.toSorted((a, b) => b.time - a.time),
  now: badgeNow,
  isCodePath: (path) => path.endsWith(".ts"),
  repositoryStart: 0,
  historyContributors: 2,
  historyHasOtherOffsets: false,
  founded: { files: 0, ofFiles: 100 },
  ...overrides,
});

export const kindsOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  overrides: Partial<ContributorBadgeFacts> = {},
): ReadonlyArray<string> =>
  contributorBadges(ada, badgeFacts(commits, overrides)).map(
    ({ kind }) => kind,
  );

export const territory = (
  path: string,
  files = 5,
  activeExperts: ReadonlyArray<string> = [ada],
) => ({
  path,
  kind: "package" as const,
  paths: Array.from({ length: files }, (_, i) => `${path}/f${i}.ts`),
  activeExperts,
});
