import type { InspectResult } from "@codesaga/engine";

import { escapeForTerminal } from "../escape.js";
import { count, plural } from "./format.js";

type InspectedTypeScript = NonNullable<
  InspectResult["matches"][number]["typescript"]
>;
type FileList = InspectedTypeScript["importedBy"];

const SEPARATOR = " · ";

const fileListLine = (label: string, { files, top }: FileList): string => {
  if (files === 0) {
    return `${label} no file`;
  }
  const names = top.map((path) => escapeForTerminal(path)).join(", ");
  const more = files - top.length;
  return `${label} ${plural(files, "file")}: ${names}${more > 0 ? ` and ${count(more)} more` : ""}`;
};

const figuresLine = (typescript: InspectedTypeScript): string =>
  [
    ...(typescript.files === 0
      ? []
      : [
          `${plural(typescript.files, "file")} parsed${typescript.testFiles === 0 ? "" : `, ${count(typescript.testFiles)} of them tests`}`,
        ]),
    ...(typescript.declarationFiles === 0
      ? []
      : [plural(typescript.declarationFiles, "declaration file")]),
    ...(typescript.skipped === 0
      ? []
      : [`${count(typescript.skipped)} skipped`]),
    ...(typescript.files === 0
      ? []
      : [
          `hardest function ${count(typescript.maxComplexity)}`,
          `${count(typescript.complexFunctions)} at 15 or more`,
          `${count(typescript.escapes)} escape ${typescript.escapes === 1 ? "hatch" : "hatches"}`,
          ...(typescript.directives === 0
            ? []
            : [plural(typescript.directives, "@ts directive")]),
        ]),
    ...(typescript.strict === undefined
      ? []
      : [`strict ${String(typescript.strict)}`]),
  ].join(SEPARATOR);

export const inspectTypeScriptLines = ({
  typescript,
}: {
  readonly typescript?: InspectedTypeScript | undefined;
}): ReadonlyArray<string> =>
  typescript === undefined
    ? []
    : [
        figuresLine(typescript),
        ...typescript.hardest.map(
          ({ name, path, line, complexity }) =>
            `  ${count(complexity)} ${escapeForTerminal(name)} at ${escapeForTerminal(path)}:${line}`,
        ),
        fileListLine("imported by", typescript.importedBy),
        fileListLine("tested by", typescript.testedBy),
      ];
