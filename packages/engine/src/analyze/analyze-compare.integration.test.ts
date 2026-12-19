import { assert, layer } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";

import { analyzeOptionsFor } from "../testing/analyze-options.js";
import { fieldsOf } from "../testing/error-fields.js";
import { analyzeServices } from "../testing/oxc-parser.js";
import { makeTempRepository } from "../testing/temp-repository.js";
import type { TempRepository } from "../testing/temp-repository.js";
import { InvalidCompare } from "./analysis-window.js";
import { analyze } from "./analyze.js";

const setNow = TestClock.setTime(Date.parse("2026-03-10T00:00:00Z"));

const lines = (prefix: string, count: number): string =>
  Array.from({ length: count }, (_, index) => `${prefix}${index}\n`).join("");

const ada = { name: "Ada", email: "ada@example.com" };
const grace = { name: "Grace", email: "grace@example.com" };
const linus = { name: "Linus", email: "linus@example.com" };
const dependabot = {
  name: "dependabot[bot]",
  email: "49699333+dependabot[bot]@users.noreply.github.com",
};

const commitAroundTheBoundary = (repo: TempRepository) =>
  Effect.gen(function* () {
    yield* repo.commit(
      "2026-01-05T09:00:00Z",
      { "src/a.ts": lines("a", 10), "pnpm-lock.yaml": lines("lock", 20) },
      { author: ada },
    );
    yield* repo.commit(
      "2026-01-09T00:00:00Z",
      { "src/a.ts": lines("a", 12) },
      { author: ada },
    );
    yield* repo.commit(
      "2026-01-20T12:00:00Z",
      { "src/b.ts": lines("b", 5) },
      { author: grace },
    );
    yield* repo.commit(
      "2026-02-07T23:59:59Z",
      { "pnpm-lock.yaml": lines("lock", 30) },
      { author: dependabot },
    );
    yield* repo.commit(
      "2026-02-08T00:00:00Z",
      { "src/b.ts": lines("b", 8) },
      {
        author: grace,
        message:
          "Extend b\n\nCo-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>",
      },
    );
    yield* repo.commit(
      "2026-02-20T12:00:00Z",
      { "src/c.ts": lines("c", 4) },
      { author: linus },
    );
    yield* repo.commit(
      "2026-03-05T12:00:00Z",
      { "src/a.ts": lines("a", 13) },
      { author: ada },
    );
  });

const expectedComparison = {
  previous: {
    since: "2026-01-09T00:00:00.000Z",
    until: "2026-02-08T00:00:00.000Z",
    partial: false,
    commits: 3,
    activeContributors: 2,
    added: 7,
    deleted: 0,
    automation: { human: 2, agentAssisted: 0, agent: 0, bot: 1 },
    aiShare: 0,
  },
  current: {
    commits: 3,
    activeContributors: 3,
    added: 8,
    deleted: 0,
    automation: { human: 2, agentAssisted: 1, agent: 0, bot: 0 },
    aiShare: 0.3333,
  },
  delta: {
    commits: { change: 0, ratio: 0 },
    activeContributors: { change: 1, ratio: 0.5 },
    added: { change: 1, ratio: 0.1429 },
    deleted: { change: 0, ratio: null },
    aiShare: 0.3333,
  },
};

layer(analyzeServices)("analyze --compare", (it) => {
  it.effect(
    "splits the history at the window start and reports both spans and the deltas",
    () =>
      Effect.gen(function* () {
        yield* setNow;
        const repo = yield* makeTempRepository;
        yield* commitAroundTheBoundary(repo);

        const report = yield* analyze(
          analyzeOptionsFor(repo, { compare: "30d" }),
        );

        assert.deepStrictEqual(report.window, {
          since: "2026-02-08T00:00:00.000Z",
          until: "2026-03-10T00:00:00.000Z",
          commits: 3,
        });
        assert.deepStrictEqual(report.comparison, expectedComparison);
      }),
  );

  it.effect(
    "marks a previous span that starts before the first commit as partial",
    () =>
      Effect.gen(function* () {
        yield* setNow;
        const repo = yield* makeTempRepository;
        yield* commitAroundTheBoundary(repo);

        const report = yield* analyze(
          analyzeOptionsFor(repo, { compare: "60d" }),
        );

        assert.strictEqual(report.comparison?.previous.partial, true);
        assert.strictEqual(report.comparison?.previous.commits, 1);
      }),
  );

  it.effect("leaves the comparison out without --compare", () =>
    Effect.gen(function* () {
      yield* setNow;
      const repo = yield* makeTempRepository;
      yield* commitAroundTheBoundary(repo);

      const report = yield* analyze(analyzeOptionsFor(repo));

      assert.notProperty(report, "comparison");
    }),
  );

  it.effect("rejects --compare together with --since", () =>
    Effect.gen(function* () {
      yield* setNow;
      const repo = yield* makeTempRepository;
      yield* commitAroundTheBoundary(repo);

      const failure = yield* Effect.flip(
        analyze(analyzeOptionsFor(repo, { compare: "30d", since: "60d" })),
      );

      assert.deepStrictEqual(
        fieldsOf(failure),
        fieldsOf(new InvalidCompare({ input: "30d", reason: "withSince" })),
      );
    }),
  );
});
