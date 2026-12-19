import { formatCount, formatNoun } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type Ecosystem = NonNullable<TypeScriptDeepDive["ecosystem"]>;
type Tool = Ecosystem["tools"][number];

const CATEGORIES: readonly {
  readonly key: Tool["category"];
  readonly label: string;
}[] = [
  { key: "framework", label: "Frameworks" },
  { key: "server", label: "Servers" },
  { key: "data", label: "Data" },
  { key: "library", label: "Libraries" },
  { key: "validation", label: "Validation" },
  { key: "test", label: "Testing" },
  { key: "build", label: "Build" },
  { key: "lint", label: "Lint" },
  { key: "format", label: "Format" },
  { key: "monorepo", label: "Monorepo" },
];

type ToolChip = {
  readonly name: string;
  readonly detail: string;
};

export type ToolGroup = {
  readonly label: string;
  readonly tools: readonly ToolChip[];
};

export const toolGroups = ({ tools }: Ecosystem): ToolGroup[] =>
  CATEGORIES.flatMap(({ key, label }) => {
    const inCategory = tools.filter(({ category }) => category === key);
    return inCategory.length === 0
      ? []
      : [
          {
            label,
            tools: inCategory.map(({ name, files }) => ({
              name,
              detail: files === 0 ? "declared only" : formatNoun(files, "file"),
            })),
          },
        ];
  });

export type ImportedRow = {
  readonly name: string;
  readonly files: string;
  readonly fraction: number;
};

export const importedRows = (list: Ecosystem["packages"]): ImportedRow[] => {
  const most = Math.max(1, ...list.map(({ files }) => files));
  return list.map(({ name, files }) => ({
    name,
    files: formatCount(files),
    fraction: files / most,
  }));
};

export const ecosystemFacts = ({
  dependencies,
  hooks,
  undeclared,
}: Ecosystem): string[] => [
  dependencies.manifests === 0
    ? "No package.json was read."
    : `${formatNoun(dependencies.manifests, "package.json file")} declare ${formatCount(dependencies.runtime)} runtime and ${formatCount(dependencies.dev)} development dependencies.`,
  ...(hooks.calls === 0
    ? []
    : [
        `${formatNoun(hooks.calls, "hook call")} (functions named use…) in ${formatNoun(hooks.files, "file")}.`,
      ]),
  ...(undeclared === 0
    ? []
    : [
        `${formatNoun(undeclared, "bare specifier")} no manifest declares: path aliases, or dependencies declared outside the analyzed files.`,
      ]),
];

export const ecosystemTeaser = ({ tools }: Ecosystem): string => {
  if (tools.length === 0) {
    return "No known tool detected";
  }
  const names = tools.slice(0, 3).map(({ name }) => name);
  const more = tools.length - names.length;
  return `${names.join(", ")}${more > 0 ? ` and ${formatCount(more)} more` : ""}`;
};
