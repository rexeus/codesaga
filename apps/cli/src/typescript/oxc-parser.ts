import { availableParallelism } from "node:os";

import {
  isFileDigest,
  isFileFacts,
  TypeScriptParser,
  unavailableParser,
} from "@codesaga/engine";
import type { FactsResult } from "@codesaga/engine";
import { Effect, Layer } from "effect";

import { forkWorker } from "./child-worker.js";
import type { ChildCommand } from "./child-worker.js";
import { makePool } from "./parse-pool.js";
import type { PoolReadiness } from "./parse-pool.js";

const PARSER_NAME = "oxc-parser";
const MAX_PARSE_PROCESSES = 4;

const checked =
  <Facts>(isFacts: (value: unknown) => value is Facts) =>
  (result: FactsResult<unknown>): FactsResult<Facts> => {
    if (result.kind === "skipped") {
      return result;
    }
    return isFacts(result.facts)
      ? { kind: "parsed", facts: result.facts }
      : { kind: "skipped", reason: "parser-error" };
  };

const poolSize = (): number =>
  Math.max(1, Math.min(MAX_PARSE_PROCESSES, availableParallelism() - 1));

export const currentProgram = (): ChildCommand => ({
  entry: process.argv[1] ?? "",
  execArgv: process.execArgv,
});

const statusOf = (readiness: PoolReadiness) =>
  readiness.kind === "ready"
    ? ({
        kind: "ready",
        name: PARSER_NAME,
        version: readiness.version,
      } as const)
    : ({
        kind: "unavailable",
        name: PARSER_NAME,
        reason: readiness.reason,
      } as const);

const verdictsOf = <Facts>(
  work: () => Promise<ReadonlyArray<FactsResult<unknown>>>,
  isFacts: (value: unknown) => value is Facts,
) =>
  Effect.promise(work).pipe(
    Effect.map((results) => results.map((result) => checked(isFacts)(result))),
  );

export const makeOxcParserLayer = (program: ChildCommand) =>
  Layer.effect(
    TypeScriptParser,
    Effect.gen(function* () {
      const pool = makePool(() => forkWorker(program), poolSize());
      yield* Effect.addFinalizer(() =>
        Effect.sync(() => {
          pool.stop();
        }),
      );
      const readiness = yield* Effect.cached(
        Effect.promise(() => pool.ready()),
      );
      return TypeScriptParser.of({
        status: Effect.map(readiness, statusOf),
        factsOf: (sources) =>
          Effect.flatMap(readiness, (state) =>
            state.kind === "ready"
              ? verdictsOf(() => pool.factsOf(sources), isFileFacts)
              : unavailableParser(PARSER_NAME, state.reason).factsOf(sources),
          ),
        digestsOf: (sources) =>
          Effect.flatMap(readiness, (state) =>
            state.kind === "ready"
              ? verdictsOf(() => pool.digestsOf(sources), isFileDigest)
              : unavailableParser(PARSER_NAME, state.reason).digestsOf(sources),
          ),
      });
    }),
  );
