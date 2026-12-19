import type { Node } from "@oxc-project/types";

import { CHILD_KEYS } from "./node-children.js";

export type NodeVisitor = {
  readonly enter: (node: Node) => void;
  readonly leave?: ((node: Node) => void) | undefined;
};

const isNode = (value: unknown): value is Node =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string";

const visit = (value: unknown, visitor: NodeVisitor): void => {
  if (Array.isArray(value)) {
    for (const item of value) {
      visit(item, visitor);
    }
  } else if (isNode(value)) {
    walk(value, visitor);
  }
};

const walkListed = (
  root: Node,
  keys: ReadonlyArray<string>,
  visitor: NodeVisitor,
): void => {
  for (const key of keys) {
    const value: unknown = Reflect.get(root, key);
    if (typeof value === "object" && value !== null) {
      visit(value, visitor);
    }
  }
};

export const walk = (root: Node, visitor: NodeVisitor): void => {
  visitor.enter(root);
  if (root.type === "Identifier") {
    if (root.decorators !== undefined && root.decorators.length > 0) {
      visit(root.decorators, visitor);
    }
    if (root.typeAnnotation !== undefined && root.typeAnnotation !== null) {
      walk(root.typeAnnotation, visitor);
    }
    visitor.leave?.(root);
    return;
  }
  const keys = CHILD_KEYS.get(root.type);
  if (keys === undefined) {
    for (const key in root) {
      if (key !== "parent") {
        visit(Reflect.get(root, key), visitor);
      }
    }
  } else {
    walkListed(root, keys, visitor);
  }
  visitor.leave?.(root);
};

export type NodeOfType<Type extends string> = Node extends infer Candidate
  ? Candidate extends { readonly type: infer Own }
    ? Type extends Own
      ? Candidate
      : never
    : never
  : never;

export type NodeHandlers = {
  readonly [Type in Node["type"]]?: (node: NodeOfType<Type>) => void;
};

export const onNodes = (handlers: NodeHandlers): ((node: Node) => void) => {
  const byType = new Map<string, unknown>(Object.entries(handlers));
  return (node) => {
    const handler = byType.get(node.type);
    if (typeof handler === "function") {
      Reflect.apply(handler, handlers, [node]);
    }
  };
};
