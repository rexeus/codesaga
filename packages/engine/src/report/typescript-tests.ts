import { Schema } from "effect";

const Count = Schema.Natural;

export const Tests = Schema.Struct({
  files: Count,
  frameworks: Schema.Array(Schema.String),
  cases: Count,
  parameterized: Count,
  skipped: Count,
  focused: Count,
  todo: Count,
  focusedFiles: Schema.Array(Schema.String).check(Schema.isMaxLength(5)),
  focusedFileCount: Count,
  assertions: Schema.Array(Count),
  snapshots: Count,
  typeTests: Count,
});
export type Tests = typeof Tests.Type;
