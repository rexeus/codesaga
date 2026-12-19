import { digestOfSource, factsOfSource } from "@codesaga/engine";

import { loadOxcParser } from "./oxc-loader.js";
import { isParseRequest } from "./parse-protocol.js";
import type { ChildReady, ParseReply } from "./parse-protocol.js";

const reply = (message: ChildReady | ParseReply): void => {
  process.send?.(message);
};

const firstLine = (cause: unknown): string =>
  (cause instanceof Error ? cause.message : String(cause)).split("\n")[0] ?? "";

process.on("disconnect", () => {
  process.exit(0);
});

try {
  const { version, parse } = await loadOxcParser();
  process.on("message", (message: unknown) => {
    if (isParseRequest(message)) {
      reply({
        type: "verdicts",
        results: message.sources.map((source) =>
          message.kind === "digest"
            ? digestOfSource(parse, source)
            : factsOfSource(parse, source),
        ),
      });
    }
  });
  reply({ type: "ready", version });
} catch (cause) {
  process.send?.({ type: "unavailable", reason: firstLine(cause) }, () => {
    process.exit(0);
  });
}
