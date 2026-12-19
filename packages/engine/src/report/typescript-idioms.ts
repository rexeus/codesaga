import { Schema } from "effect";

const Count = Schema.Natural;

export const Idioms = Schema.Struct({
  files: Count,
  declarations: Schema.Struct({ interfaces: Count, objectTypes: Count }),
  enums: Schema.Struct({ enums: Count, stringUnions: Count }),
  topLevel: Schema.Struct({
    classes: Count,
    functions: Count,
    arrowConsts: Count,
  }),
  async: Schema.Struct({ awaits: Count, thenCalls: Count }),
  privacy: Schema.Struct({ hashPrivate: Count, privateModifiers: Count }),
  exports: Schema.Struct({ defaultExports: Count, namedExports: Count }),
  bindings: Schema.Struct({ consts: Count, lets: Count, vars: Count }),
  iteration: Schema.Struct({ forOf: Count, forEachCalls: Count }),
  mutation: Schema.Struct({
    mutationCalls: Count,
    transformCalls: Count,
    spreads: Count,
  }),
  nullish: Schema.Struct({ optionalChains: Count, nullishCoalescing: Count }),
});
export type Idioms = typeof Idioms.Type;
