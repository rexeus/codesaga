export type IdiomFacts = {
  readonly interfaces: number;
  readonly objectTypes: number;
  readonly enums: number;
  readonly stringUnions: number;
  readonly classes: number;
  readonly functions: number;
  readonly arrowConsts: number;
  readonly awaits: number;
  readonly thenCalls: number;
  readonly hashPrivate: number;
  readonly privateModifiers: number;
  readonly defaultExports: number;
  readonly namedExports: number;
  readonly consts: number;
  readonly lets: number;
  readonly vars: number;
  readonly forOf: number;
  readonly forEachCalls: number;
  readonly mutationCalls: number;
  readonly transformCalls: number;
  readonly spreads: number;
  readonly optionalChains: number;
  readonly nullishCoalescing: number;
  readonly namespaces: number;
  readonly parameterProperties: number;
  readonly decorators: number;
};

export type IdiomCounts = { -readonly [Key in keyof IdiomFacts]: number };

export const noIdioms = (): IdiomCounts => ({
  interfaces: 0,
  objectTypes: 0,
  enums: 0,
  stringUnions: 0,
  classes: 0,
  functions: 0,
  arrowConsts: 0,
  awaits: 0,
  thenCalls: 0,
  hashPrivate: 0,
  privateModifiers: 0,
  defaultExports: 0,
  namedExports: 0,
  consts: 0,
  lets: 0,
  vars: 0,
  forOf: 0,
  forEachCalls: 0,
  mutationCalls: 0,
  transformCalls: 0,
  spreads: 0,
  optionalChains: 0,
  nullishCoalescing: 0,
  namespaces: 0,
  parameterProperties: 0,
  decorators: 0,
});
