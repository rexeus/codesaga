export const FILE_DIGEST_VERSION = 2;

type DigestFunction = readonly [name: string, complexity: number];

export type FileDigest = {
  readonly version: typeof FILE_DIGEST_VERSION;
  readonly lines: number;
  readonly any: number;
  readonly escapes: number;
  /** `@ts-` directives and lint disables. */
  readonly suppressions: number;
  readonly functions: number;
  readonly complexFunctions: number;
  readonly notable: ReadonlyArray<DigestFunction>;
  readonly esm: boolean;
  readonly commonjs: boolean;
  readonly testCases: number;
  readonly focusedTests: number;
  readonly declarations: number;
  readonly exportedFunctions: number;
};

const ROW_LENGTH = 12;

const NUMBER_FIELDS = [
  "lines",
  "any",
  "escapes",
  "suppressions",
  "functions",
  "complexFunctions",
  "testCases",
  "focusedTests",
  "declarations",
  "exportedFunctions",
] as const;

export const isFileDigest = (value: unknown): value is FileDigest =>
  typeof value === "object" &&
  value !== null &&
  "version" in value &&
  value.version === FILE_DIGEST_VERSION &&
  NUMBER_FIELDS.every(
    (field) => typeof Reflect.get(value, field) === "number",
  ) &&
  Array.isArray(Reflect.get(value, "notable")) &&
  typeof Reflect.get(value, "esm") === "boolean" &&
  typeof Reflect.get(value, "commonjs") === "boolean";

export const digestRow = (digest: FileDigest): ReadonlyArray<unknown> => [
  digest.lines,
  digest.any,
  digest.escapes,
  digest.suppressions,
  digest.functions,
  digest.complexFunctions,
  (digest.esm ? 1 : 0) + (digest.commonjs ? 2 : 0),
  digest.testCases,
  digest.focusedTests,
  digest.declarations,
  digest.exportedFunctions,
  digest.notable,
];

export const digestOfRow = (row: unknown): FileDigest | undefined => {
  if (!Array.isArray(row) || row.length !== ROW_LENGTH) {
    return undefined;
  }
  const values: ReadonlyArray<unknown> = row;
  const [
    lines,
    anys,
    escapes,
    suppressions,
    functions,
    complexFunctions,
    modules,
    testCases,
    focusedTests,
    declarations,
    exportedFunctions,
    notable,
  ] = values;
  const digest = {
    version: FILE_DIGEST_VERSION,
    lines,
    any: anys,
    escapes,
    suppressions,
    functions,
    complexFunctions,
    notable,
    esm: typeof modules === "number" && (modules & 1) === 1,
    commonjs: typeof modules === "number" && (modules & 2) === 2,
    testCases,
    focusedTests,
    declarations,
    exportedFunctions,
  };
  return isFileDigest(digest) ? digest : undefined;
};
