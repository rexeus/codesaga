import type { Node } from "@oxc-project/types";

import type { FactsCollector } from "../parsed-source.js";
import { onNodes } from "../walk.js";
import type { NodeOfType } from "../walk.js";
import { complexityHandlers } from "./complexity-handlers.js";
import { declaredNames } from "./declared-names.js";
import { functionFactsOf } from "./function-facts.js";
import type { FunctionFacts, MeasuredFunction } from "./function-facts.js";
import { newFrame } from "./function-frame.js";
import type { Frame } from "./function-frame.js";
import { ANONYMOUS, nameHandlers, shortName } from "./function-names.js";
import type { FunctionNames } from "./function-names.js";
import { COMPLEXITY_LIMIT } from "./function-thresholds.js";
import { lineIndexOf } from "./line-index.js";

type FunctionNode =
  | NodeOfType<"FunctionDeclaration">
  | NodeOfType<"ArrowFunctionExpression">
  | NodeOfType<"StaticBlock">;

const parametersOf = (node: FunctionNode): number =>
  node.type === "StaticBlock"
    ? 0
    : node.params.filter(
        (parameter) =>
          !(parameter.type === "Identifier" && parameter.name === "this"),
      ).length;

const declaredOf = (node: FunctionNode): (() => ReadonlySet<string>) => {
  let names: ReadonlySet<string> | undefined;
  return () => {
    names ??=
      node.type === "StaticBlock"
        ? declaredNames([], node)
        : declaredNames(node.params, node.body);
    return names;
  };
};

const frameOf = (
  node: FunctionNode,
  names: FunctionNames,
  parent: Frame | undefined,
): Frame => {
  const named = names.get(node);
  const own = node.type === "StaticBlock" ? undefined : node.id?.name;
  const inherited =
    parent === undefined ? ANONYMOUS : `${parent.name} > ${ANONYMOUS}`;
  return newFrame({
    name: shortName(own ?? named?.name ?? inherited),
    bindings: [own, named?.binding].filter((name) => name !== undefined),
    declared: declaredOf(node),
    method: named?.method,
    start: named?.start ?? node.start,
    end: node.end,
    parameters: parametersOf(node),
  });
};

const deepen = (frame: Frame | undefined, by: number): void => {
  if (frame !== undefined) {
    frame.nesting += by;
  }
};

const functionStack = (names: FunctionNames, text: string) => {
  const lines = lineIndexOf(text);
  const frames: Frame[] = [];
  const measured: MeasuredFunction[] = [];
  const measure = (
    frame: Frame,
    insideHard: boolean,
  ): ReadonlyArray<MeasuredFunction> => [
    {
      name: frame.name,
      line: lines.lineAt(frame.start),
      complexity: frame.complexity,
      lines: lines.nonBlankLines(frame.start, frame.end),
      parameters: frame.parameters,
      depth: frame.depth,
      insideHard,
    },
    ...frame.children.flatMap((child) =>
      measure(child, insideHard || frame.complexity >= COMPLEXITY_LIMIT),
    ),
  ];
  const open = (node: FunctionNode): void => {
    const frame = frameOf(node, names, frames.at(-1));
    frames.at(-1)?.children.push(frame);
    frames.push(frame);
  };
  const close = (): void => {
    const frame = frames.pop();
    if (frame === undefined) {
      return;
    }
    frame.complexity += frame.recursive ? 1 : 0;
    if (frames.length === 0) {
      measured.push(...measure(frame, false));
    }
  };
  return { frames, measured, open, close };
};

export const functionCollector = (
  text: string,
): FactsCollector<FunctionFacts> => {
  const names: FunctionNames = new WeakMap();
  const { frames, measured, open, close } = functionStack(names, text);
  const raised = new Set<Node>();
  const enter = onNodes({
    ...nameHandlers(names),
    ...complexityHandlers({
      frames,
      raise: (...nodes) => {
        for (const node of nodes) {
          if (node !== null && node !== undefined) {
            raised.add(node);
          }
        }
      },
    }),
    FunctionDeclaration: open,
    FunctionExpression: open,
    ArrowFunctionExpression: open,
    StaticBlock: open,
  });
  const leave = onNodes({
    FunctionDeclaration: close,
    FunctionExpression: close,
    ArrowFunctionExpression: close,
    StaticBlock: close,
  });
  return {
    enter: (node) => {
      if (raised.has(node)) {
        deepen(frames.at(-1), 1);
      }
      enter(node);
    },
    leave: (node) => {
      leave(node);
      if (raised.delete(node)) {
        deepen(frames.at(-1), -1);
      }
    },
    finish: () => functionFactsOf(measured),
  };
};
