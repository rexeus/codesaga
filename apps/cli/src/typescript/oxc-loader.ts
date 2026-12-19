import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

import type * as Oxc from "oxc-parser";

const installedVersion = async (): Promise<string> => {
  const manifest: unknown = JSON.parse(
    await readFile(
      createRequire(import.meta.url).resolve("oxc-parser/package.json"),
      "utf8",
    ),
  );
  if (
    typeof manifest === "object" &&
    manifest !== null &&
    "version" in manifest &&
    typeof manifest.version === "string"
  ) {
    return manifest.version;
  }
  throw new TypeError("oxc-parser's package.json declares no version");
};

const parseWith = (oxc: typeof Oxc) => {
  let raw = oxc.rawTransferSupported();
  return (
    path: string,
    text: string,
    options: Oxc.ParserOptions,
  ): Oxc.ParseResult => {
    if (raw) {
      const rawOptions = { ...options, experimentalRawTransfer: true };
      try {
        return oxc.parseSync(path, text, rawOptions);
      } catch (error) {
        if (error instanceof RangeError) {
          throw error;
        }
        raw = false;
      }
    }
    return oxc.parseSync(path, text, options);
  };
};

export const loadOxcParser = async () => {
  const oxc = await import("oxc-parser");
  return { version: await installedVersion(), parse: parseWith(oxc) };
};
