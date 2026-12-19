import { Schema } from "effect";

const Count = Schema.Natural;

const byMeasure = <S extends Schema.Top>(value: S) =>
  Schema.Struct({
    any: value,
    assertions: value,
    doubleAssertions: value,
    asAny: value,
    assertionChains: value,
    anyOutsideAssertions: value,
    benignAny: value,
    nonNull: value,
    /** `@ts-ignore` comments, which stay silent when the line has no error. */
    tsIgnore: value,
    /** `@ts-expect-error` comments, which fail when the line has no error. */
    tsExpectError: value,
    /** `@ts-nocheck` comments. */
    tsNocheck: value,
    /** `eslint-disable*`, `oxlint-disable*` and `biome-ignore` comments. */
    lintDisables: value,
    satisfies: value,
    unknown: value,
    typePredicates: value,
  });

const TypeSafetyPart = Schema.Struct({
  files: Count,
  lines: Count,
  filesWithEscape: Count,
  escapeFileShare: Schema.Finite.check(
    Schema.isBetween({ minimum: 0, maximum: 1 }),
  ),
  escapes: Count,
  escapesPer1000: Schema.Finite,
  counts: byMeasure(Count),
  per1000: byMeasure(Schema.Finite),
});

export const TypeSafety = Schema.Struct({
  production: TypeSafetyPart,
  tests: TypeSafetyPart,
  /** Files with a `@ts-nocheck` comment, tests included, first by path; at most five. */
  nocheckFiles: Schema.Array(Schema.String).check(Schema.isMaxLength(5)),
});
export type TypeSafety = typeof TypeSafety.Type;
