import {
  digestOfSource,
  factsOfSource,
  TypeScriptParser,
} from "@codesaga/engine";
import { Effect, Layer } from "effect";

import { loadOxcParser } from "../typescript/oxc-loader.js";

export const inProcessParserLayer = Layer.effect(
  TypeScriptParser,
  Effect.promise(async () => {
    const { version, parse } = await loadOxcParser();
    return TypeScriptParser.of({
      status: Effect.succeed({ kind: "ready", name: "oxc-parser", version }),
      factsOf: (sources) =>
        Effect.sync(() =>
          sources.map((source) => factsOfSource(parse, source)),
        ),
      digestsOf: (sources) =>
        Effect.sync(() =>
          sources.map((source) => digestOfSource(parse, source)),
        ),
    });
  }),
);
