import { Schema } from "effect";

import { TerritoryBadge } from "./badges.js";
import { CodeStats } from "./code-stats.js";
import { TerritoryTypeScript } from "./typescript-territory.js";

const Count = Schema.Natural;

export const LineOwners = Schema.Struct({
  lines: Schema.Natural,
  skippedFiles: Schema.Natural,
  owners: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      email: Schema.String,
      lines: Schema.Natural,
      share: Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
      kind: Schema.Literals(["human", "agent", "bot"]),
    }),
  ).check(Schema.isMaxLength(5)),
});

const Person = Schema.Struct({
  name: Schema.String,
  email: Schema.String,
  active: Schema.Boolean,
  lastCommitAt: Schema.String,
});

export const Expert = Schema.Struct({
  ...Person.fields,
  files: Count,
  soleFiles: Count,
  share: Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
});

const DirectoryKnowledge = Schema.Struct({
  path: Schema.String,
  files: Count,
  truckFactor: Count,
  island: Schema.Boolean,
  orphaned: Schema.Boolean,
  experts: Schema.Array(Expert).check(Schema.isMaxLength(5)),
  reasons: Schema.Array(Schema.String),
  lineOwners: Schema.optionalKey(LineOwners),
});

const TerritoryFields = Schema.Struct({
  ...DirectoryKnowledge.fields,
  kind: Schema.Literals(["package", "folder", "other"]),
  lastChangedAt: Schema.String,
  stats: CodeStats,
  typescript: Schema.optionalKey(TerritoryTypeScript),
  badges: Schema.Array(TerritoryBadge),
  totalTerritories: Count,
  splitReason: Schema.optionalKey(Schema.String),
  splitDetail: Schema.optionalKey(
    Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  ),
});

type TerritoryOwn = typeof TerritoryFields.Type;

export type Territory = TerritoryOwn & {
  readonly territories: ReadonlyArray<Territory>;
};

const Territory: Schema.Codec<Territory> = Schema.Struct({
  ...TerritoryFields.fields,
  territories: Schema.Array(
    Schema.suspend((): Schema.Codec<Territory> => Territory),
  ),
});

const Territories = Schema.Struct({
  detail: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  recommendedDetail: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  maxDetail: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  reason: Schema.String,
  totalTerritories: Count,
  territories: Schema.Array(Territory),
});

export const Knowledge = Schema.Struct({
  files: Count,
  withoutExpert: Count,
  withoutActiveExpert: Count,
  truckFactor: Schema.Struct({
    value: Count,
    people: Schema.Array(Person),
  }),
  directories: Schema.Array(DirectoryKnowledge),
  territories: Territories,
  lineOwners: Schema.optionalKey(LineOwners),
});
