import type { CallExpression } from "@oxc-project/types";

import { histogram } from "../../stats/histogram.js";
import type { FactsCollector } from "../parsed-source.js";
import { onNodes } from "../walk.js";
import { signalOf, testCallOf } from "./test-calls.js";
import type { TestCall } from "./test-calls.js";

export const ASSERTION_EDGES: ReadonlyArray<number> = [1, 2, 4];

export type TestFacts = {
  readonly cases: number;
  readonly parameterized: number;
  readonly skipped: number;
  readonly focused: number;
  readonly todo: number;
  readonly assertions: ReadonlyArray<number>;
  readonly snapshots: number;
  readonly typeTests: number;
};

export const testCollector = (): FactsCollector<TestFacts> => {
  const counts = {
    cases: 0,
    parameterized: 0,
    skipped: 0,
    focused: 0,
    todo: 0,
    snapshots: 0,
    typeTests: 0,
  };
  const open: { readonly node: object; assertions: number }[] = [];
  const perCase: number[] = [];
  const declare = (call: TestCall, node: CallExpression): void => {
    const isCase = call.kind === "case";
    counts.cases += isCase ? 1 : 0;
    counts.parameterized += isCase && call.each ? 1 : 0;
    counts.skipped += call.skipped ? 1 : 0;
    counts.focused += call.focused ? 1 : 0;
    counts.todo += isCase && call.todo ? 1 : 0;
    if (isCase && !call.todo) {
      open.push({ node, assertions: 0 });
    }
  };
  const observe = (node: CallExpression): void => {
    const signal = signalOf(node);
    counts.snapshots += signal === "snapshot" ? 1 : 0;
    counts.typeTests += signal === "type-test" ? 1 : 0;
    const current = open.at(-1);
    if (signal === "assertion" && current !== undefined) {
      current.assertions += 1;
    }
  };
  return {
    enter: onNodes({
      CallExpression: (node) => {
        const call = testCallOf(node);
        if (call === undefined) {
          observe(node);
        } else {
          declare(call, node);
        }
      },
    }),
    leave: onNodes({
      CallExpression: (node) => {
        if (open.at(-1)?.node === node) {
          perCase.push(open.pop()?.assertions ?? 0);
        }
      },
    }),
    finish: () => ({
      ...counts,
      assertions: histogram(perCase, ASSERTION_EDGES),
    }),
  };
};
