import type { Report } from "@codesaga/engine";

type Language = Report["overview"]["languages"][number];

export type LanguageShare = {
  readonly name: string;
  readonly files: number;
  readonly loc: number;
  readonly percent: number;
  readonly entity: string;
};

const MAX_NAMED = 7;
const TENTHS = 1000;

const foldTail = (languages: readonly Language[]): Language[] => {
  if (languages.length <= MAX_NAMED) {
    return [...languages];
  }
  const tail = languages.slice(MAX_NAMED);
  return [
    ...languages.slice(0, MAX_NAMED),
    {
      name: "Other",
      files: tail.reduce((sum, { files }) => sum + files, 0),
      loc: tail.reduce((sum, { loc }) => sum + loc, 0),
    },
  ];
};

const tenthsOfPercent = (values: readonly number[]): number[] => {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total === 0) {
    return values.map(() => 0);
  }
  const exact = values.map((value) => (value / total) * TENTHS);
  const tenths = exact.map((value) => Math.floor(value));
  const missing = TENTHS - tenths.reduce((sum, value) => sum + value, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .toSorted((left, right) => right.remainder - left.remainder);
  for (const { index } of byRemainder.slice(0, missing)) {
    tenths[index] = (tenths[index] ?? 0) + 1;
  }
  return tenths;
};

export const languageEntities = (
  languages: readonly { readonly name: string }[],
): ((name: string) => string) => {
  const slots = new Map(
    languages
      .slice(0, MAX_NAMED)
      .map(({ name }, index) => [name, `slot-${index + 1}`]),
  );
  return (name) => slots.get(name) ?? "slot-other";
};

export const languageShares = (
  languages: readonly Language[],
  entityOf: (name: string) => string = languageEntities(languages),
): LanguageShare[] => {
  const folded = foldTail(languages);
  const tenths = tenthsOfPercent(folded.map(({ loc }) => loc));
  return folded.map(({ name, files, loc }, index) => ({
    name,
    files,
    loc,
    percent: (tenths[index] ?? 0) / 10,
    entity: entityOf(name),
  }));
};
