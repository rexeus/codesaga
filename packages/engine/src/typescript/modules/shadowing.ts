import type { Node } from "@oxc-project/types";

import { declarationOf, identifierName } from "../node-guards.js";
import { onNodes } from "../walk.js";
import type { NodeHandlers } from "../walk.js";

const TRACKED = new Set(["require", "exports", "module"]);

const trackedNamesOf = (
  pattern: Node | null | undefined,
): ReadonlyArray<string> => {
  if (pattern?.type === "AssignmentPattern") {
    return trackedNamesOf(pattern.left);
  }
  const name = identifierName(pattern);
  return name !== undefined && TRACKED.has(name) ? [name] : [];
};

const declaredBy = (statement: Node): ReadonlyArray<string> => {
  if (statement.type === "ImportDeclaration") {
    return statement.specifiers.flatMap(({ local }) => trackedNamesOf(local));
  }
  if (statement.type === "VariableDeclaration") {
    return statement.declarations.flatMap(({ id }) => trackedNamesOf(id));
  }
  if (
    statement.type === "FunctionDeclaration" ||
    statement.type === "ClassDeclaration" ||
    statement.type === "TSImportEqualsDeclaration"
  ) {
    return trackedNamesOf(statement.id);
  }
  return [];
};

const parametersOf = (node: {
  readonly params: ReadonlyArray<Node>;
}): ReadonlyArray<string> =>
  node.params.flatMap((parameter) => trackedNamesOf(parameter));

export type Shadowing = {
  readonly isBound: (name: string) => boolean;
  readonly enter: (node: Node) => void;
  readonly leave: (node: Node) => void;
};

export const shadowing = (): Shadowing => {
  const topLevel = new Set<string>();
  const parameters = new Map<string, number>();
  const adjust = (names: ReadonlyArray<string>, by: 1 | -1): void => {
    for (const name of names) {
      parameters.set(name, (parameters.get(name) ?? 0) + by);
    }
  };
  const entering = (node: { readonly params: ReadonlyArray<Node> }): void => {
    adjust(parametersOf(node), 1);
  };
  const leaving = (node: { readonly params: ReadonlyArray<Node> }): void => {
    adjust(parametersOf(node), -1);
  };
  const enter: NodeHandlers = {
    Program: ({ body }) => {
      for (const statement of body) {
        const declaration = declarationOf(statement);
        for (const name of [
          ...declaredBy(statement),
          ...(declaration === null ? [] : declaredBy(declaration)),
        ]) {
          topLevel.add(name);
        }
      }
    },
    FunctionDeclaration: entering,
    FunctionExpression: entering,
    ArrowFunctionExpression: entering,
  };
  const leave: NodeHandlers = {
    FunctionDeclaration: leaving,
    FunctionExpression: leaving,
    ArrowFunctionExpression: leaving,
  };
  return {
    isBound: (name) => topLevel.has(name) || (parameters.get(name) ?? 0) > 0,
    enter: onNodes(enter),
    leave: onNodes(leave),
  };
};
