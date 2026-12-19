import type { Node } from "@oxc-project/types";

const isNode = (value: unknown): value is Node =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  typeof value.type === "string";

const partsOf = (pattern: Node): ReadonlyArray<Node | null> => {
  if (pattern.type === "ObjectPattern") {
    return pattern.properties.map((property) =>
      property.type === "Property" ? property.value : property,
    );
  }
  if (pattern.type === "ArrayPattern") {
    return pattern.elements;
  }
  if (pattern.type === "AssignmentPattern") {
    return [pattern.left];
  }
  if (pattern.type === "RestElement") {
    return [pattern.argument];
  }
  return pattern.type === "TSParameterProperty" ? [pattern.parameter] : [];
};

const addPattern = (
  pattern: Node | null | undefined,
  names: Set<string>,
): void => {
  if (pattern === null || pattern === undefined) {
    return;
  }
  if (pattern.type === "Identifier") {
    names.add(pattern.name);
    return;
  }
  for (const part of partsOf(pattern)) {
    addPattern(part, names);
  }
};

const declare = (node: Node, names: Set<string>): boolean => {
  if (
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression"
  ) {
    return false;
  }
  if (node.type === "FunctionDeclaration" || node.type === "ClassDeclaration") {
    names.add(node.id?.name ?? "");
    return node.type === "ClassDeclaration";
  }
  if (node.type === "VariableDeclarator") {
    addPattern(node.id, names);
  } else if (node.type === "CatchClause") {
    addPattern(node.param, names);
  }
  return true;
};

const scan = (value: unknown, names: Set<string>): void => {
  if (Array.isArray(value)) {
    for (const item of value) {
      scan(item, names);
    }
  } else if (isNode(value) && declare(value, names)) {
    for (const key in value) {
      if (key !== "parent") {
        scan(Reflect.get(value, key), names);
      }
    }
  }
};

export const declaredNames = (
  params: ReadonlyArray<Node>,
  body: Node | null,
): ReadonlySet<string> => {
  const names = new Set<string>();
  for (const parameter of params) {
    addPattern(parameter, names);
  }
  scan(body, names);
  names.delete("");
  return names;
};
