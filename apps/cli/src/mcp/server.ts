import { Layer, Logger } from "effect";
import { McpProtocol, McpServer } from "effect/ai";

import { version } from "../version.js";
import { makeHandlers } from "./handlers.js";
import { CodesagaToolkit } from "./tools.js";

export const McpServerLive = McpServer.toolkit(CodesagaToolkit).pipe(
  Layer.provideMerge(CodesagaToolkit.toLayer(makeHandlers)),
  Layer.provide(
    McpServer.layerStdio({
      name: "codesaga",
      version,
      protocols: [
        McpProtocol.v2025_11_25,
        McpProtocol.v2025_06_18,
        McpProtocol.v2025_03_26,
        McpProtocol.v2024_11_05,
      ],
    }),
  ),
  Layer.provide(Layer.succeed(Logger.LogToStderr, true)),
);
