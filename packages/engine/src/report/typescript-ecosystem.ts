import { Schema } from "effect";

const Count = Schema.Natural;

const ToolCategory = Schema.Literals([
  "framework",
  "server",
  "data",
  "library",
  "validation",
  "test",
  "lint",
  "format",
  "build",
  "monorepo",
]);

const ImportedPackage = Schema.Struct({ name: Schema.String, files: Count });

export const Ecosystem = Schema.Struct({
  tools: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      category: ToolCategory,
      files: Count,
      declaredIn: Count,
    }),
  ),
  packages: Schema.Array(ImportedPackage).check(Schema.isMaxLength(10)),
  undeclared: Count,
  nodeBuiltins: Schema.Array(ImportedPackage).check(Schema.isMaxLength(10)),
  dependencies: Schema.Struct({
    manifests: Count,
    runtime: Count,
    dev: Count,
  }),
  hooks: Schema.Struct({ calls: Count, files: Count }),
});
export type Ecosystem = typeof Ecosystem.Type;
