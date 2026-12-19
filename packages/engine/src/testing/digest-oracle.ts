import {
  digestOfSource,
  factsOfSource,
} from "../typescript/facts-of-source.js";
import type { FileFacts } from "../typescript/file-facts.js";
import { oxcParse } from "./oxc-parser.js";

const sharedWith = (facts: FileFacts, text: string) => {
  const { typeSafety, modules, functions, tests } = facts;
  const suppressions =
    typeSafety.tsIgnore +
    typeSafety.tsExpectError +
    typeSafety.tsNocheck +
    typeSafety.lintDisables;
  return {
    lines: text.split("\n").filter((line) => line.trim() !== "").length,
    any: typeSafety.any,
    escapes:
      typeSafety.anyOutsideAssertions +
      typeSafety.assertionChains +
      typeSafety.nonNull +
      suppressions,
    suppressions,
    functions: functions.count,
    complexFunctions:
      (functions.complexity[3] ?? 0) + (functions.complexity[4] ?? 0),
    notable: functions.notable.map(({ name, complexity }) => [
      name,
      complexity,
    ]),
    esm: modules.esm > 0,
    commonjs: modules.commonjs > 0,
    testCases: tests.cases,
    focusedTests: tests.focused,
  };
};

export const bothOf = (path: string, text: string) => {
  const digest = digestOfSource(oxcParse, { path, text });
  const facts = factsOfSource(oxcParse, { path, text });
  if (digest.kind !== "parsed" || facts.kind !== "parsed") {
    return undefined;
  }
  const { facts: counted } = digest;
  return {
    digest: {
      lines: counted.lines,
      any: counted.any,
      escapes: counted.escapes,
      suppressions: counted.suppressions,
      functions: counted.functions,
      complexFunctions: counted.complexFunctions,
      notable: counted.notable,
      esm: counted.esm,
      commonjs: counted.commonjs,
      testCases: counted.testCases,
      focusedTests: counted.focusedTests,
    },
    facts: sharedWith(facts.facts, text),
  };
};
