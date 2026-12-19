import { Schema } from "effect";

import { TerritoryStrict } from "./typescript-strictness.js";

const Count = Schema.Natural;

const FileList = Schema.Struct({
  files: Count,
  top: Schema.Array(Schema.String).check(Schema.isMaxLength(5)),
});

export const InspectTypeScript = Schema.Struct({
  files: Count,
  testFiles: Count,
  declarationFiles: Count,
  skipped: Count,
  maxComplexity: Count,
  complexFunctions: Count,
  hardest: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      path: Schema.String,
      line: Count,
      complexity: Count,
    }),
  ).check(Schema.isMaxLength(3)),
  escapes: Count,
  /** `@ts-ignore`, `@ts-expect-error` and `@ts-nocheck` comments in the parsed production files. */
  directives: Count,
  importedBy: FileList,
  testedBy: FileList,
  strict: Schema.optionalKey(TerritoryStrict),
});
export type InspectTypeScript = typeof InspectTypeScript.Type;
