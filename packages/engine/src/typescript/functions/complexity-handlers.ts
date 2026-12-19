// Unlike the whitepaper's total for a method, each function is scored apart, as eslint-plugin-sonarjs reports it.

import type { Node } from "@oxc-project/types";

import type { NodeHandlers } from "../walk.js";
import { countStructure } from "./function-frame.js";
import type { Frame } from "./function-frame.js";
import { isCountedOperator, sequenceIncrements } from "./logical-sequences.js";

export type Scope = {
  readonly frames: ReadonlyArray<Frame>;
  readonly raise: (...nodes: ReadonlyArray<Node | null | undefined>) => void;
};

const frameNamed = (
  frames: ReadonlyArray<Frame>,
  name: string,
): Frame | undefined => {
  if (!frames.some(({ bindings }) => bindings.includes(name))) {
    return undefined;
  }
  for (const frame of frames.toReversed()) {
    if (frame.declared().has(name)) {
      return undefined;
    }
    if (frame.bindings.includes(name)) {
      return frame;
    }
  }
  return undefined;
};

const recursiveFrame = (
  frames: ReadonlyArray<Frame>,
  callee: Node,
): Frame | undefined => {
  if (callee.type === "Identifier") {
    return frameNamed(frames, callee.name);
  }
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.object.type === "ThisExpression" &&
    callee.property.type === "Identifier"
  ) {
    const { name } = callee.property;
    return frames.findLast(({ method }) => method === name);
  }
  return undefined;
};

const currentOf = (scope: Scope): Frame | undefined => scope.frames.at(-1);

const nestingHandlers = (scope: Scope): NodeHandlers => {
  const elseIfs = new WeakSet<Node>();
  const nest = (...bodies: ReadonlyArray<Node | null>): void => {
    const frame = currentOf(scope);
    if (frame !== undefined) {
      countStructure(frame);
      scope.raise(...bodies);
    }
  };
  const nestBody = ({ body }: { readonly body: Node }): void => {
    nest(body);
  };
  return {
    IfStatement: (node) => {
      const frame = currentOf(scope);
      if (frame === undefined) {
        return;
      }
      if (elseIfs.has(node)) {
        frame.complexity += 1;
      } else {
        countStructure(frame);
      }
      scope.raise(node.consequent);
      const { alternate } = node;
      if (alternate?.type === "IfStatement") {
        elseIfs.add(alternate);
      } else if (alternate !== null) {
        frame.complexity += 1;
        scope.raise(alternate);
      }
    },
    ConditionalExpression: ({ consequent, alternate }) => {
      nest(consequent, alternate);
    },
    SwitchStatement: ({ cases }) => {
      nest(...cases);
    },
    CatchClause: nestBody,
    ForStatement: nestBody,
    ForInStatement: nestBody,
    ForOfStatement: nestBody,
    WhileStatement: nestBody,
    DoWhileStatement: nestBody,
  };
};

const flatHandlers = (scope: Scope): NodeHandlers => {
  const sequences = new WeakSet<Node>();
  const jump = ({ label }: { readonly label: Node | null }): void => {
    const frame = currentOf(scope);
    if (frame !== undefined && label !== null) {
      frame.complexity += 1;
    }
  };
  return {
    LogicalExpression: (node) => {
      const frame = currentOf(scope);
      if (
        frame !== undefined &&
        isCountedOperator(node.operator) &&
        !sequences.has(node)
      ) {
        frame.complexity += sequenceIncrements(node, sequences);
      }
    },
    BreakStatement: jump,
    ContinueStatement: jump,
    CallExpression: ({ callee }) => {
      const frame = recursiveFrame(scope.frames, callee);
      if (frame !== undefined) {
        frame.recursive = true;
      }
    },
  };
};

export const complexityHandlers = (scope: Scope): NodeHandlers => ({
  ...nestingHandlers(scope),
  ...flatHandlers(scope),
});
