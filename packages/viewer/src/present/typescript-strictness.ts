import { formatShareExact } from "./code-stats.js";
import { formatCount, formatNoun } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type Strictness = NonNullable<TypeScriptDeepDive["strictness"]>;
type Config = Strictness["configs"][number];
type OptionKey =
  | "strict"
  | "noUncheckedIndexedAccess"
  | "exactOptionalPropertyTypes"
  | "noImplicitOverride"
  | "verbatimModuleSyntax";

export type OptionState = "on" | "off" | "unknown";

const OPTIONS: readonly OptionKey[] = [
  "strict",
  "noUncheckedIndexedAccess",
  "exactOptionalPropertyTypes",
  "noImplicitOverride",
  "verbatimModuleSyntax",
];

const stateOf = (setting: true | false | "unknown"): OptionState => {
  if (setting === "unknown") {
    return "unknown";
  }
  return setting ? "on" : "off";
};

export type OptionRow = {
  readonly option: string;
  readonly share: string;
  readonly segments: readonly {
    readonly state: OptionState;
    readonly files: number;
    readonly label: string;
  }[];
};

const STATES: readonly OptionState[] = ["on", "off", "unknown"];

const filesIn = (
  configs: readonly Config[],
  option: OptionKey,
  state: OptionState,
): number =>
  configs
    .filter((config) => stateOf(config[option]) === state)
    .reduce((sum, { files }) => sum + files, 0);

export const optionRows = ({ configs }: Strictness): OptionRow[] => {
  const total = configs.reduce((sum, { files }) => sum + files, 0);
  if (total === 0) {
    return [];
  }
  return OPTIONS.map((option) => {
    const segments = STATES.map((state) => ({
      state,
      files: filesIn(configs, option, state),
      label: { on: "on", off: "off", unknown: "unknown" }[state],
    })).filter(({ files }) => files > 0);
    const on = filesIn(configs, option, "on");
    return {
      option,
      share: formatShareExact(on, total),
      segments,
    };
  });
};

export const strictFiles = ({
  configs,
  totalConfigs,
}: Strictness): {
  readonly on: number;
  readonly total: number;
  readonly listedOnly: boolean;
} | null => {
  const total = configs.reduce((sum, { files }) => sum + files, 0);
  return total === 0
    ? null
    : {
        on: filesIn(configs, "strict", "on"),
        total,
        listedOnly: configs.length < totalConfigs,
      };
};

export type ConfigRow = {
  readonly path: string;
  readonly files: string;
  readonly flags: readonly {
    readonly option: string;
    readonly state: OptionState;
  }[];
  readonly notes: readonly string[];
};

const notesOf = ({ strictExceptions, unresolved }: Config) => [
  ...(strictExceptions.length === 0
    ? []
    : [`sets ${strictExceptions.join(", ")} apart from strict`]),
  ...(unresolved.length === 0
    ? []
    : [`could not read ${unresolved.join(", ")}`]),
];

export const configRows = ({ configs }: Strictness): ConfigRow[] =>
  configs.map((config) => ({
    path: config.path,
    files: formatNoun(config.files, "file"),
    flags: OPTIONS.map((option) => ({
      option,
      state: stateOf(config[option]),
    })),
    notes: notesOf(config),
  }));

export type StrictnessFacts = {
  readonly lines: readonly string[];
  readonly truncated: string | null;
};

const defaultPhrase = (byDefault: true | false | "unknown"): string => {
  if (byDefault === "unknown") {
    return "what an unset strict means is not known";
  }
  return `an unset strict is ${byDefault ? "on" : "off"} by default`;
};

export const strictnessFacts = (strictness: Strictness): StrictnessFacts => {
  const { typescript, configs, totalConfigs, governedFiles, ungovernedFiles } =
    strictness;
  return {
    lines: [
      typescript.declared === null
        ? "No TypeScript version is declared in the root package.json."
        : `TypeScript ${typescript.declared} is declared; ${defaultPhrase(typescript.strictByDefault)}.`,
      `${formatNoun(governedFiles, "file")} governed by ${formatNoun(totalConfigs, "config")}, ${formatCount(ungovernedFiles)} by none.`,
    ],
    truncated:
      configs.length < totalConfigs
        ? `The report lists ${formatCount(configs.length)} of ${formatCount(totalConfigs)} configs, and the bars cover the files of those.`
        : null,
  };
};
