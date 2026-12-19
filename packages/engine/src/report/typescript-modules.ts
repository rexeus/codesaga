import { Schema } from "effect";

const Count = Schema.Natural;

export const Modules = Schema.Struct({
  files: Count,
  esmFiles: Count,
  commonjsFiles: Count,
  bothFiles: Count,
  imports: Schema.Struct({ declarations: Count, typeOnly: Count }),
  nonErasable: Schema.Struct({
    files: Count,
    enums: Count,
    namespaces: Count,
    parameterProperties: Count,
    decorators: Count,
  }),
  packageTypes: Schema.Struct({
    module: Count,
    commonjs: Count,
    unspecified: Count,
  }),
});
export type Modules = typeof Modules.Type;
