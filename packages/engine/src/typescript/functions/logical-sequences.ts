import type { Expression, LogicalExpression, Node } from "@oxc-project/types";

import { unwrapExpression } from "../node-guards.js";

export const isCountedOperator = (operator: string): boolean =>
  operator === "&&" || operator === "||";

const operatorsOf = (
  expression: Expression,
  seen: WeakSet<Node>,
): ReadonlyArray<string> => {
  const inner = unwrapExpression(expression);
  if (
    inner.type !== "LogicalExpression" ||
    !isCountedOperator(inner.operator)
  ) {
    return [];
  }
  seen.add(inner);
  return [
    ...operatorsOf(inner.left, seen),
    inner.operator,
    ...operatorsOf(inner.right, seen),
  ];
};

export const sequenceIncrements = (
  node: LogicalExpression,
  seen: WeakSet<Node>,
): number => {
  const operators = operatorsOf(node, seen);
  return operators.filter(
    (operator, index) => index === 0 || operator !== operators[index - 1],
  ).length;
};
