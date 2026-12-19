import { Effect } from "effect";
import type { FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { Git } from "../git/git.js";
import type { Report } from "../report/report.js";
import { gatherTypeScript } from "../typescript/gather-typescript.js";
import { gatherHistoryFacts } from "../typescript/history-facts.js";
import type { TypeScriptParser } from "../typescript/typescript-parser.js";
import { buildReport } from "./build-report.js";
import { gatherFacts } from "./gather.js";
import type { AnalyzeError, AnalyzeOptions } from "./gather.js";

export const analyze = (
  options: AnalyzeOptions,
): Effect.Effect<
  Report,
  AnalyzeError,
  | ChildProcessSpawner.ChildProcessSpawner
  | FileSystem.FileSystem
  | Path.Path
  | TypeScriptParser
> =>
  Effect.gen(function* () {
    const facts = yield* gatherFacts(options);
    const typescript = yield* gatherTypeScript(
      facts.root,
      facts.universe,
      facts.projectFiles,
    );
    const { head } = facts.repository;
    const historyFacts =
      typescript === undefined ||
      head === null ||
      options.typescriptHistory === false
        ? undefined
        : yield* gatherHistoryFacts({
            root: facts.root,
            head,
            shallow: facts.repository.shallow,
            toolVersion: options.toolVersion,
            commits: facts.commits,
            include: options.include,
            exclude: options.exclude,
            useCache: options.cache ?? true,
          }).pipe(Effect.provide(Git.layer(facts.root)));
    return buildReport({ ...facts, typescript, historyFacts });
  });
