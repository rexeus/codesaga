import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { ChildCommand } from "../typescript/child-worker.js";

export const sourceProgram = (): ChildCommand => ({
  entry: fileURLToPath(new URL("../bin.ts", import.meta.url)),
  execArgv: [
    "--import",
    pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href,
  ],
});
