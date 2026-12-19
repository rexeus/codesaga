import { Schema } from "effect";

const Count = Schema.Natural;

export const Markers = Schema.Struct({
  files: Count,
  lines: Count,
  todo: Count,
  fixme: Count,
  hack: Count,
  xxx: Count,
  deprecated: Count,
  exportedDeclarations: Count,
  documentedExports: Count,
  documentedShare: Schema.Finite.check(
    Schema.isBetween({ minimum: 0, maximum: 1 }),
  ),
});
export type Markers = typeof Markers.Type;
