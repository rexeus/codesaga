import type { Class, Node } from "@oxc-project/types";

import { identifierName } from "../node-guards.js";
import type { NodeHandlers } from "../walk.js";

type FunctionName = {
  readonly name: string;
  readonly binding?: string;
  readonly method?: string;
  readonly start?: number;
};

export type FunctionNames = WeakMap<Node, FunctionName>;

export const ANONYMOUS = "(anonymous)";

const MAX_NAME_LENGTH = 80;

export const shortName = (name: string): string =>
  name.length > MAX_NAME_LENGTH
    ? `${name.slice(0, MAX_NAME_LENGTH - 1)}…`
    : name;

const functionOf = (node: Node | null | undefined): Node | undefined => {
  if (node === null || node === undefined) {
    return undefined;
  }
  if (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  ) {
    return node;
  }
  return node.type === "ParenthesizedExpression" ||
    node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "TSNonNullExpression"
    ? functionOf(node.expression)
    : undefined;
};

const keyName = (key: Node, computed: boolean): string => {
  if (computed) {
    return "[computed]";
  }
  if (key.type === "PrivateIdentifier") {
    return `#${key.name}`;
  }
  if (key.type === "Literal") {
    return String(key.value);
  }
  return identifierName(key) ?? "[computed]";
};

const register = (
  names: FunctionNames,
  value: Node | null | undefined,
  name: FunctionName,
): void => {
  const target = functionOf(value);
  if (target !== undefined) {
    names.set(target, name);
  }
};

const nameMembers = (names: FunctionNames, node: Class): void => {
  const owner = node.id?.name;
  const qualified = (member: string): string =>
    owner === undefined ? member : `${owner}.${member}`;
  for (const member of node.body.body) {
    if (member.type === "StaticBlock") {
      names.set(member, { name: qualified("static") });
    } else if (
      member.type === "MethodDefinition" ||
      member.type === "PropertyDefinition"
    ) {
      const key = keyName(member.key, member.computed);
      register(names, member.value, {
        name: qualified(key),
        method: key,
        start: member.start,
      });
    }
  }
};

export const nameHandlers = (names: FunctionNames): NodeHandlers => ({
  VariableDeclarator: ({ id, init }) => {
    const name = identifierName(id);
    if (name !== undefined) {
      register(names, init, { name, binding: name });
    }
  },
  AssignmentExpression: ({ operator, left, right }) => {
    if (operator !== "=") {
      return;
    }
    const bound = identifierName(left);
    if (bound !== undefined) {
      register(names, right, { name: bound, binding: bound });
    } else if (left.type === "MemberExpression" && !left.computed) {
      const member = identifierName(left.property);
      if (member !== undefined) {
        register(names, right, { name: member, method: member });
      }
    }
  },
  Property: ({ key, value, computed, method, kind, start }) => {
    const member = keyName(key, computed);
    const accessor = method || kind !== "init";
    register(names, value, {
      name: member,
      start,
      ...(accessor ? { method: member } : {}),
    });
  },
  ClassDeclaration: (node) => {
    nameMembers(names, node);
  },
  ClassExpression: (node) => {
    nameMembers(names, node);
  },
  ExportDefaultDeclaration: ({ declaration }) => {
    const unnamed =
      declaration.type !== "FunctionDeclaration" || declaration.id === null;
    if (unnamed) {
      register(names, declaration, { name: "default" });
    }
  },
});
