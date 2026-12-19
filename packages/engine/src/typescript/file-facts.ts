import { ecosystemCollector } from "./ecosystem/hook-facts.js";
import type { EcosystemFacts } from "./ecosystem/hook-facts.js";
import { functionCollector } from "./functions/function-collector.js";
import type { FunctionFacts } from "./functions/function-facts.js";
import { idiomCollector } from "./idioms/idiom-collector.js";
import type { IdiomFacts } from "./idioms/idiom-facts.js";
import { markersOf } from "./markers/marker-facts.js";
import type { MarkerFacts } from "./markers/marker-facts.js";
import { moduleCollector } from "./modules/module-facts.js";
import type { ModuleFacts } from "./modules/module-facts.js";
import type { ParsedSource } from "./parsed-source.js";
import { testCollector } from "./tests/test-facts.js";
import type { TestFacts } from "./tests/test-facts.js";
import { typeSafetyCollector } from "./type-safety/type-safety-facts.js";
import type { TypeSafetyFacts } from "./type-safety/type-safety-facts.js";
import { walk } from "./walk.js";

const FILE_FACTS_VERSION = 10;

export type FileFacts = {
  readonly version: typeof FILE_FACTS_VERSION;
  readonly nodes: number;
  readonly typeSafety: TypeSafetyFacts;
  readonly modules: ModuleFacts;
  readonly idioms: IdiomFacts;
  readonly ecosystem: EcosystemFacts;
  readonly functions: FunctionFacts;
  readonly tests: TestFacts;
  readonly markers: MarkerFacts;
};

export const isFileFacts = (value: unknown): value is FileFacts =>
  typeof value === "object" &&
  value !== null &&
  "version" in value &&
  value.version === FILE_FACTS_VERSION;

export const fileFactsOf = (parsed: ParsedSource, text: string): FileFacts => {
  let nodes = 0;
  const typeSafety = typeSafetyCollector();
  const modules = moduleCollector();
  const idioms = idiomCollector();
  const ecosystem = ecosystemCollector();
  const functions = functionCollector(text);
  const tests = testCollector();
  const collectors = [typeSafety, modules, idioms, ecosystem, functions, tests];
  walk(parsed.program, {
    enter: (node) => {
      nodes += 1;
      for (const collector of collectors) {
        collector.enter(node);
      }
    },
    leave: (node) => {
      for (const collector of collectors) {
        collector.leave?.(node);
      }
    },
  });
  return {
    version: FILE_FACTS_VERSION,
    nodes,
    typeSafety: typeSafety.finish(parsed),
    modules: modules.finish(parsed),
    idioms: idioms.finish(parsed),
    ecosystem: ecosystem.finish(parsed),
    functions: functions.finish(parsed),
    tests: tests.finish(parsed),
    markers: markersOf(parsed, text),
  };
};
