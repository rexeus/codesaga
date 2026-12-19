import { SIGNATURES } from "./signatures.js";
import type { PersonPattern, Signature } from "./signatures.js";

type CustomSignature = {
  readonly name: string;
  readonly emails?: ReadonlyArray<string>;
  readonly names?: ReadonlyArray<string>;
};

export type CustomSignatures = {
  readonly bots?: ReadonlyArray<CustomSignature>;
  readonly agents?: ReadonlyArray<CustomSignature>;
};

const SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/gu;

const exactName = (name: string): RegExp =>
  new RegExp(`^${name.replace(SPECIAL_CHARACTERS, "\\$&")}$`, "iu");

const peopleOf = (custom: CustomSignature): ReadonlyArray<PersonPattern> => [
  ...(custom.emails ?? []).map((email) => ({ email: email.toLowerCase() })),
  ...(custom.names ?? []).map((name) => ({ name: exactName(name) })),
];

const rowsOf = (
  kind: Signature["kind"],
  customs: ReadonlyArray<CustomSignature> = [],
): ReadonlyArray<Signature> =>
  customs.map((custom) => ({
    name: custom.name,
    kind,
    people: peopleOf(custom),
  }));

export const withCustomSignatures = (
  custom: CustomSignatures | undefined,
): ReadonlyArray<Signature> =>
  custom === undefined
    ? SIGNATURES
    : [
        ...SIGNATURES,
        ...rowsOf("agent", custom.agents),
        ...rowsOf("bot", custom.bots),
      ];
