import { NodeServices } from "@effect/platform-node";
import { Layer } from "effect";

import {
  TypeScriptParser,
  unavailableParser,
} from "../typescript/typescript-parser.js";

export const servicesWithoutParser = Layer.mergeAll(
  NodeServices.layer,
  Layer.succeed(
    TypeScriptParser,
    unavailableParser("oxc-parser", "not loaded in this test"),
  ),
);
