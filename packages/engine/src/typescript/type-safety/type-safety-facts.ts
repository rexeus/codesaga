import type { Expression, Node, TSType } from "@oxc-project/types";

import type { FactsCollector } from "../parsed-source.js";
import { onNodes } from "../walk.js";
import type { NodeHandlers } from "../walk.js";
import { benignAnyOf } from "./benign-any.js";
import { suppressionsOf } from "./suppression-comments.js";
import type { SuppressionCounts } from "./suppression-comments.js";

export type TypeSafetyFacts = {
  readonly any: number;
  readonly assertions: number;
  readonly doubleAssertions: number;
  readonly asAny: number;
  readonly assertionChains: number;
  readonly anyOutsideAssertions: number;
  readonly benignAny: number;
  readonly nonNull: number;
  readonly tsIgnore: number;
  readonly tsExpectError: number;
  readonly tsNocheck: number;
  /** `eslint-disable*`, `oxlint-disable*` and `biome-ignore` comments. */
  readonly lintDisables: number;
  readonly satisfies: number;
  readonly unknown: number;
  readonly typePredicates: number;
};

type Assertion = Extract<Node, { type: "TSAsExpression" | "TSTypeAssertion" }>;

const unwrapParentheses = (expression: Expression): Expression =>
  expression.type === "ParenthesizedExpression"
    ? unwrapParentheses(expression.expression)
    : expression;

const isConstType = (type: TSType): boolean =>
  type.type === "TSTypeReference" &&
  type.typeName.type === "Identifier" &&
  type.typeName.name === "const";

const isCountedAssertion = (node: Node): node is Assertion =>
  (node.type === "TSAsExpression" || node.type === "TSTypeAssertion") &&
  !isConstType(node.typeAnnotation);

const isEscapeThroughType = ({ type }: TSType): boolean =>
  type === "TSUnknownKeyword" || type === "TSAnyKeyword";

const isViaCast = (operand: Expression): boolean =>
  (operand.type === "TSAsExpression" || operand.type === "TSTypeAssertion") &&
  isEscapeThroughType(operand.typeAnnotation);

type Tally = {
  -readonly [
    Key in keyof Omit<TypeSafetyFacts, keyof SuppressionCounts>
  ]: number;
} & {
  readonly benign: WeakSet<Node>;
  readonly wrapped: WeakSet<Node>;
  readonly targets: WeakSet<Node>;
  insideTarget: number;
};

const noTally = (): Tally => ({
  any: 0,
  assertions: 0,
  doubleAssertions: 0,
  asAny: 0,
  assertionChains: 0,
  anyOutsideAssertions: 0,
  benignAny: 0,
  nonNull: 0,
  satisfies: 0,
  unknown: 0,
  typePredicates: 0,
  benign: new WeakSet(),
  wrapped: new WeakSet(),
  targets: new WeakSet(),
  insideTarget: 0,
});

const assertionHandlers = (tally: Tally): NodeHandlers => {
  const countAssertion = (node: Node): void => {
    if (!isCountedAssertion(node)) {
      return;
    }
    const operand = unwrapParentheses(node.expression);
    tally.assertions += 1;
    tally.asAny += node.typeAnnotation.type === "TSAnyKeyword" ? 1 : 0;
    tally.doubleAssertions += isViaCast(operand) ? 1 : 0;
    tally.assertionChains += tally.wrapped.has(node) ? 0 : 1;
    tally.wrapped.add(operand);
    tally.targets.add(node.typeAnnotation);
  };
  return {
    TSAnyKeyword: (node) => {
      tally.any += 1;
      if (tally.benign.has(node)) {
        tally.benignAny += 1;
      } else if (tally.insideTarget === 0) {
        tally.anyOutsideAssertions += 1;
      }
    },
    TSAsExpression: countAssertion,
    TSTypeAssertion: countAssertion,
    RestElement: ({ typeAnnotation }) => {
      benignAnyOf(typeAnnotation?.typeAnnotation, tally.benign);
    },
    TSTypeParameter: ({ constraint }) => {
      benignAnyOf(constraint, tally.benign);
    },
  };
};

const simpleHandlers = (tally: Tally): NodeHandlers => ({
  TSUnknownKeyword: () => {
    tally.unknown += 1;
  },
  TSNonNullExpression: () => {
    tally.nonNull += 1;
  },
  TSSatisfiesExpression: () => {
    tally.satisfies += 1;
  },
  TSTypePredicate: () => {
    tally.typePredicates += 1;
  },
});

export const typeSafetyCollector = (): FactsCollector<TypeSafetyFacts> => {
  const tally = noTally();
  const handlers = onNodes({
    ...assertionHandlers(tally),
    ...simpleHandlers(tally),
  });
  return {
    enter: (node) => {
      tally.insideTarget += tally.targets.has(node) ? 1 : 0;
      handlers(node);
    },
    leave: (node) => {
      tally.insideTarget -= tally.targets.has(node) ? 1 : 0;
    },
    finish: ({ comments }) => ({
      any: tally.any,
      assertions: tally.assertions,
      doubleAssertions: tally.doubleAssertions,
      asAny: tally.asAny,
      assertionChains: tally.assertionChains,
      anyOutsideAssertions: tally.anyOutsideAssertions,
      benignAny: tally.benignAny,
      nonNull: tally.nonNull,
      satisfies: tally.satisfies,
      unknown: tally.unknown,
      typePredicates: tally.typePredicates,
      ...suppressionsOf(comments),
    }),
  };
};
