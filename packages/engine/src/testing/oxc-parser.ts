import { NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { parseSync } from "oxc-parser";

import {
  digestOfSource,
  factsOfSource,
} from "../typescript/facts-of-source.js";
import type { ParseSource } from "../typescript/facts-of-source.js";
import { TypeScriptParser } from "../typescript/typescript-parser.js";

export const oxcParse: ParseSource = (path, text, options) =>
  parseSync(path, text, options);

const oxcParserLayer = Layer.succeed(
  TypeScriptParser,
  TypeScriptParser.of({
    status: Effect.succeed({
      kind: "ready",
      name: "oxc-parser",
      version: "test",
    }),
    factsOf: (sources) =>
      Effect.sync(() =>
        sources.map((source) => factsOfSource(oxcParse, source)),
      ),
    digestsOf: (sources) =>
      Effect.sync(() =>
        sources.map((source) => digestOfSource(oxcParse, source)),
      ),
  }),
);

export const analyzeServices = Layer.mergeAll(
  NodeServices.layer,
  oxcParserLayer,
);
