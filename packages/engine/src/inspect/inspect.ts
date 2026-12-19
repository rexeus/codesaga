import { Effect } from "effect";
import type { FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { gatherFacts } from "../analyze/gather.js";
import type { AnalyzeError, AnalyzeOptions } from "../analyze/gather.js";
import type { InspectResult } from "../report/inspect-result.js";
import { gatherInspectedTypeScript } from "../typescript/inspect/gather-inspected.js";
import type { TypeScriptParser } from "../typescript/typescript-parser.js";
import { buildInspectResult } from "./build-inspect.js";
import { pathsMatching } from "./match-paths.js";

export const inspect = (
  options: Omit<AnalyzeOptions, "compare" | "detail"> & {
    readonly patterns: ReadonlyArray<string>;
  },
): Effect.Effect<
  InspectResult,
  AnalyzeError,
  | ChildProcessSpawner.ChildProcessSpawner
  | FileSystem.FileSystem
  | Path.Path
  | TypeScriptParser
> =>
  Effect.gen(function* () {
    const facts = yield* gatherFacts(options);
    const paths = facts.universe.map(({ path }) => path);
    const typescript = yield* gatherInspectedTypeScript(
      facts.root,
      facts.universe,
      facts.projectFiles,
      options.patterns.flatMap((pattern) => pathsMatching(pattern, paths)),
    );
    return buildInspectResult(facts, options.patterns, typescript);
  });
