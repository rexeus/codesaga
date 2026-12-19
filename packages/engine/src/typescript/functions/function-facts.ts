import { tallyOf } from "../../stats/distribution.js";
import { histogram } from "../../stats/histogram.js";
import {
  COMPLEXITY_EDGES,
  COMPLEXITY_LIMIT,
  LENGTH_EDGES,
  MAX_NOTABLE_PER_FILE,
  MAX_PARAMETERS,
  NOTABLE_MIN_COMPLEXITY,
} from "./function-thresholds.js";

type NotableFunction = {
  readonly name: string;
  readonly line: number;
  readonly complexity: number;
  readonly lines: number;
};

/**
 * The functions of one file, every function including callbacks and nested
 * functions, each scored from its own body: the structures of a function
 * nested in it are the nested one's, and the function around adds no nesting
 * (the way eslint-plugin-sonarjs reports a function). Every count is
 * additive across files. Functions of 15 or more are `complexity[3]` plus
 * `complexity[4]`.
 */
export type FunctionFacts = {
  readonly count: number;
  readonly complexity: ReadonlyArray<number>;
  readonly lengths: ReadonlyArray<number>;
  readonly scores: ReadonlyArray<readonly [number, number]>;
  readonly hardLines: number;
  readonly longParameterLists: number;
  readonly maxDepth: number;
  readonly notable: ReadonlyArray<NotableFunction>;
};

export type MeasuredFunction = NotableFunction & {
  readonly parameters: number;
  readonly depth: number;
  readonly insideHard: boolean;
};

const byHardness = (left: NotableFunction, right: NotableFunction): number =>
  right.complexity - left.complexity || left.line - right.line;

export const functionFactsOf = (
  measured: ReadonlyArray<MeasuredFunction>,
): FunctionFacts => {
  const hard = measured.filter(
    ({ complexity, insideHard }) =>
      complexity >= COMPLEXITY_LIMIT && !insideHard,
  );
  return {
    count: measured.length,
    complexity: histogram(
      measured.map(({ complexity }) => complexity),
      COMPLEXITY_EDGES,
    ),
    lengths: histogram(
      measured.map(({ lines }) => lines),
      LENGTH_EDGES,
    ),
    scores: [...tallyOf(measured.map(({ complexity }) => complexity))].toSorted(
      ([left], [right]) => left - right,
    ),
    hardLines: hard.reduce((total, { lines }) => total + lines, 0),
    longParameterLists: measured.filter(
      ({ parameters }) => parameters > MAX_PARAMETERS,
    ).length,
    maxDepth: measured.reduce(
      (deepest, { depth }) => Math.max(deepest, depth),
      0,
    ),
    notable: measured
      .filter(({ complexity }) => complexity >= NOTABLE_MIN_COMPLEXITY)
      .map(({ name, line, complexity, lines }) => ({
        name,
        line,
        complexity,
        lines,
      }))
      .toSorted(byHardness)
      .slice(0, MAX_NOTABLE_PER_FILE),
  };
};
