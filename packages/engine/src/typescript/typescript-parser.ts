import { Context, Effect } from "effect";

import type {
  DigestResult,
  FactsResult,
  SourceText,
} from "./facts-of-source.js";

export type ParserStatus =
  | {
      readonly kind: "ready";
      readonly name: string;
      readonly version: string;
    }
  | {
      readonly kind: "unavailable";
      readonly name: string;
      readonly reason: string;
    };

export class TypeScriptParser extends Context.Service<
  TypeScriptParser,
  {
    readonly status: Effect.Effect<ParserStatus>;
    factsOf(
      sources: ReadonlyArray<SourceText>,
    ): Effect.Effect<ReadonlyArray<FactsResult>>;
    digestsOf(
      sources: ReadonlyArray<SourceText>,
    ): Effect.Effect<ReadonlyArray<DigestResult>>;
  }
>()("@codesaga/engine/typescript/TypeScriptParser") {}

const UNAVAILABLE: FactsResult<never> = {
  kind: "skipped",
  reason: "parser-unavailable",
};

export const unavailableParser = (
  name: string,
  reason: string,
): TypeScriptParser["Service"] =>
  TypeScriptParser.of({
    status: Effect.succeed({ kind: "unavailable", name, reason }),
    factsOf: (sources) => Effect.succeed(sources.map(() => UNAVAILABLE)),
    digestsOf: (sources) => Effect.succeed(sources.map(() => UNAVAILABLE)),
  });
