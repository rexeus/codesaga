import { Schema } from "effect";

export class NothingMatched extends Schema.TaggedError<NothingMatched>()(
  "NothingMatched",
  { patterns: Schema.Array(Schema.String) },
) {}

export const noFileMatches = (patterns: ReadonlyArray<string>): string =>
  `no file matches ${patterns.map((pattern) => `"${pattern}"`).join(", ")} (patterns are relative to the repository root)`;
