import type { Expression, Node, Statement } from "@oxc-project/types";

export const identifierName = (
  node: Node | null | undefined,
): string | undefined => (node?.type === "Identifier" ? node.name : undefined);

export const stringValue = (
  node: Node | null | undefined,
): string | undefined =>
  node?.type === "Literal" && typeof node.value === "string"
    ? node.value
    : undefined;

export const staticString = (
  node: Node | null | undefined,
): string | undefined => {
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? undefined;
  }
  return stringValue(node);
};

export const calledMethod = (
  callee: Node,
): { readonly object: Node; readonly name: string } | undefined => {
  if (callee.type !== "MemberExpression" || callee.computed) {
    return undefined;
  }
  const name = identifierName(callee.property);
  return name === undefined ? undefined : { object: callee.object, name };
};

export const declarationOf = (statement: Statement): Node | null =>
  statement.type === "ExportNamedDeclaration" ||
  statement.type === "ExportDefaultDeclaration"
    ? statement.declaration
    : statement;

export const unwrapExpression = (expression: Expression): Expression =>
  expression.type === "ParenthesizedExpression" ||
  expression.type === "TSAsExpression" ||
  expression.type === "TSSatisfiesExpression" ||
  expression.type === "TSNonNullExpression" ||
  expression.type === "TSTypeAssertion"
    ? unwrapExpression(expression.expression)
    : expression;
