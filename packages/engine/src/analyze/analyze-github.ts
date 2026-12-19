import type { FileSystem, Path } from "effect";
import { Effect } from "effect";
import type { HttpClient } from "effect/http";
import type { ChildProcessSpawner } from "effect/process";

import { locateRepository } from "../git/repository.js";
import type { GithubError } from "../github/github-errors.js";
import { searchPullRequests } from "../github/pull-request-search.js";
import { resolveGithubSource } from "../github/source.js";
import { pullRequestsSection } from "../pull-requests/pull-requests.js";
import type { Report } from "../report/report.js";
import type { TypeScriptParser } from "../typescript/typescript-parser.js";
import { analyze } from "./analyze.js";
import type { AnalyzeError, AnalyzeOptions } from "./gather.js";

export const analyzeWithGithub = (
  options: AnalyzeOptions,
): Effect.Effect<
  Report,
  AnalyzeError | GithubError,
  | ChildProcessSpawner.ChildProcessSpawner
  | FileSystem.FileSystem
  | HttpClient.HttpClient
  | Path.Path
  | TypeScriptParser
> =>
  Effect.gen(function* () {
    const source = yield* resolveGithubSource(
      yield* locateRepository(options.cwd),
    );
    const report = yield* analyze(options);
    const { pulls, truncated, reviewsTruncated } = yield* searchPullRequests(
      source,
      report.window.since,
    );
    return {
      ...report,
      pullRequests: pullRequestsSection({
        host: source.host,
        repository: source.repository,
        pulls,
        truncated,
        reviewsTruncated,
        window: report.window,
        months: report.activity.months.map(({ month }) => month),
      }),
    };
  });
