#!/usr/bin/env node
import { PARSE_CHILD_ENV } from "./typescript/parse-protocol.js";

if (process.env[PARSE_CHILD_ENV] === "1" && process.send !== undefined) {
  await import("./typescript/parse-child.js");
} else {
  await import("./main.js");
}
