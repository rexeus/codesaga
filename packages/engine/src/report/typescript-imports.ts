import { Schema } from "effect";

const Count = Schema.Natural;
const Share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

export const TerritoryRef = Schema.Struct({
  path: Schema.String,
  kind: Schema.Literals(["package", "folder", "other"]),
});
export type TerritoryRef = typeof TerritoryRef.Type;

const FileCount = Schema.Struct({ path: Schema.String, count: Count });

const Cycle = Schema.Struct({
  size: Count,
  files: Schema.Array(Schema.String).check(Schema.isMaxLength(10)),
  territories: Count,
});

const Cycles = Schema.Struct({
  count: Count,
  largest: Count,
  top: Schema.Array(Cycle).check(Schema.isMaxLength(3)),
  withTypes: Schema.Struct({ count: Count, largest: Count }),
  typeOnly: Count,
});

const Unresolved = Schema.Struct({
  count: Count,
  share: Share,
  top: Schema.Array(
    Schema.Struct({ specifier: Schema.String, files: Count }),
  ).check(Schema.isMaxLength(5)),
});

const FileImports = Schema.Struct({
  files: Count,
  testFiles: Count,
  edges: Schema.Struct({ value: Count, typeOnly: Count, tests: Count }),
  external: Count,
  assets: Count,
  dynamicUnresolvable: Count,
  unresolved: Unresolved,
  cycles: Cycles,
  fanIn: Schema.Struct({
    median: Schema.Finite,
    top: Schema.Array(FileCount).check(Schema.isMaxLength(5)),
  }),
  fanOut: Schema.Struct({
    top: Schema.Array(FileCount).check(Schema.isMaxLength(5)),
  }),
});

const MapTerritory = Schema.Struct({
  ...TerritoryRef.fields,
  files: Count,
  ca: Count,
  ce: Count,
  instability: Schema.optionalKey(Share),
});

const MapEdge = Schema.Struct({
  from: TerritoryRef,
  to: TerritoryRef,
  files: Count,
  typeOnlyFiles: Count,
});

const TowardLessStable = Schema.Struct({
  from: TerritoryRef,
  to: TerritoryRef,
  files: Count,
  fromInstability: Share,
  toInstability: Share,
});

const TerritoryMap = Schema.Struct({
  detail: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  totalTerritories: Count,
  territories: Schema.Array(MapTerritory),
  totalEdges: Count,
  edges: Schema.Array(MapEdge),
  totalTowardLessStable: Count,
  towardLessStable: Schema.Array(TowardLessStable),
  totalMutualImports: Count,
  mutualImports: Schema.Array(
    Schema.Struct({ territories: Schema.Array(TerritoryRef) }),
  ),
  mutualImportsWithTypes: Count,
});

export const Imports = Schema.Struct({
  files: FileImports,
  territories: TerritoryMap,
});
export type Imports = typeof Imports.Type;

export type TerritoryImports = {
  readonly importsCount: number;
  readonly importedByCount: number;
  readonly inCycle: boolean;
};
