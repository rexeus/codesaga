import type {
  CallExpression,
  MemberExpression,
  Node,
} from "@oxc-project/types";

import { stringValue } from "../node-guards.js";

export type TestCall = {
  readonly kind: "case" | "suite";
  readonly each: boolean;
  readonly skipped: boolean;
  readonly focused: boolean;
  readonly todo: boolean;
};

const CASE_ROOTS = new Set(["it", "test", "specify", "fit", "xit", "xtest"]);
const SUITE_ROOTS = new Set([
  "describe",
  "suite",
  "context",
  "fdescribe",
  "xdescribe",
]);
const SKIP_ROOTS = new Set(["xit", "xtest", "xdescribe"]);
const FOCUS_ROOTS = new Set(["fit", "fdescribe"]);
const NOT_DECLARING = new Set([
  "step",
  "beforeEach",
  "afterEach",
  "beforeAll",
  "afterAll",
  "use",
  "extend",
  "configure",
  "setTimeout",
  "expect",
]);
const SUITE_MODIFIERS = new Set(["describe", "suite", "layer"]);

type Chain = {
  readonly root: string;
  readonly members: ReadonlyArray<string>;
  readonly called: ReadonlyArray<string>;
};

const appliedCallee = (node: Node): Node | undefined => {
  if (node.type === "CallExpression") {
    return node.callee;
  }
  return node.type === "TaggedTemplateExpression" ? node.tag : undefined;
};

const chainOf = (callee: Node): Chain | undefined => {
  if (callee.type === "Identifier") {
    return { root: callee.name, members: [], called: [] };
  }
  if (callee.type === "MemberExpression" && !callee.computed) {
    const inner = chainOf(callee.object);
    return inner === undefined || callee.property.type !== "Identifier"
      ? undefined
      : { ...inner, members: [...inner.members, callee.property.name] };
  }
  const target = appliedCallee(callee);
  const applied = target === undefined ? undefined : chainOf(target);
  const last = applied?.members.at(-1);
  return applied === undefined || last === undefined
    ? undefined
    : { ...applied, called: [...applied.called, last] };
};

type Shape = {
  readonly root: string;
  readonly modifiers: ReadonlyArray<string>;
  readonly applied?: string;
};

const shapeOf = (callee: Node): Shape | undefined => {
  if (callee.type === "Identifier") {
    return { root: callee.name, modifiers: [] };
  }
  if (callee.type === "MemberExpression" && !callee.computed) {
    const inner = shapeOf(callee.object);
    return inner === undefined ||
      inner.applied !== undefined ||
      callee.property.type !== "Identifier"
      ? undefined
      : { ...inner, modifiers: [...inner.modifiers, callee.property.name] };
  }
  const target = appliedCallee(callee);
  const tagged = target === undefined ? undefined : shapeOf(target);
  const last = tagged?.modifiers.at(-1);
  return tagged !== undefined && last !== undefined && last === "each"
    ? { ...tagged, applied: last }
    : undefined;
};

const isFunction = (node: Node | undefined): boolean =>
  node?.type === "ArrowFunctionExpression" ||
  node?.type === "FunctionExpression";

const bodyOf = (
  args: CallExpression["arguments"],
): "none" | "pending" | "body" => {
  const [title] = args;
  if (title === undefined) {
    return "none";
  }
  if (stringValue(title) !== undefined || title.type === "TemplateLiteral") {
    return args.length === 1 ? "pending" : "body";
  }
  const named =
    title.type === "Identifier" ||
    title.type === "MemberExpression" ||
    (title.type === "BinaryExpression" && title.operator === "+");
  return named && args.some((argument) => isFunction(argument))
    ? "body"
    : "none";
};

const isDeclaringChain = ({ root, members }: Chain): boolean =>
  (CASE_ROOTS.has(root) || SUITE_ROOTS.has(root)) &&
  !members.some((member) => NOT_DECLARING.has(member));

const callOf = (chain: Chain, pending: boolean): TestCall => {
  const marked = (name: string): boolean => chain.members.includes(name);
  const isSuite =
    SUITE_ROOTS.has(chain.root) ||
    chain.members.some((member) => SUITE_MODIFIERS.has(member));
  return {
    kind: isSuite ? "suite" : "case",
    each: chain.called.includes("each"),
    skipped: SKIP_ROOTS.has(chain.root) || marked("skip") || marked("fixme"),
    focused: FOCUS_ROOTS.has(chain.root) || marked("only"),
    todo: marked("todo") || pending,
  };
};

export const testCallOf = ({
  callee,
  arguments: args,
}: CallExpression): TestCall | undefined => {
  const chain = chainOf(callee);
  if (chain === undefined || !isDeclaringChain(chain)) {
    return undefined;
  }
  const body = bodyOf(args);
  return body === "none" ? undefined : callOf(chain, body === "pending");
};

const ASSERT_HELPER = /^assert(?:[A-Z]\w*)?$/u;
const EQUALITY = new Set([
  "strictEqual",
  "deepStrictEqual",
  "notStrictEqual",
  "notDeepStrictEqual",
  "deepEqual",
  "notDeepEqual",
]);
const EXPECT_VARIANTS = new Set(["soft", "poll"]);
const TYPE_TESTS = new Set(["expectTypeOf", "assertType", "expectType"]);
const SNAPSHOT_MATCHERS = new Set([
  "toMatchSnapshot",
  "toMatchInlineSnapshot",
  "toMatchFileSnapshot",
  "toThrowErrorMatchingSnapshot",
  "toThrowErrorMatchingInlineSnapshot",
  "toMatchImageSnapshot",
  "toHaveScreenshot",
]);

export type TestSignal = "assertion" | "type-test" | "snapshot";

const isAssertion = (callee: Node): boolean => {
  if (
    callee.type === "Identifier" &&
    (ASSERT_HELPER.test(callee.name) || EQUALITY.has(callee.name))
  ) {
    return true;
  }
  const path = shapeOf(callee);
  if (path === undefined) {
    return callee.type === "MemberExpression" && isNamedExpect(callee);
  }
  if (path.root === "expect") {
    const [variant, ...more] = path.modifiers;
    return (
      variant === undefined ||
      (more.length === 0 && EXPECT_VARIANTS.has(variant))
    );
  }
  return (
    path.root === "assert" ||
    path.modifiers.slice(0, -1).includes("assert") ||
    path.modifiers.at(-1) === "expect"
  );
};

const isNamedExpect = (callee: MemberExpression): boolean =>
  !callee.computed &&
  callee.property.type === "Identifier" &&
  callee.property.name === "expect";

export const signalOf = ({
  callee,
}: CallExpression): TestSignal | undefined => {
  if (callee.type === "Identifier" && TYPE_TESTS.has(callee.name)) {
    return "type-test";
  }
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier" &&
    SNAPSHOT_MATCHERS.has(callee.property.name)
  ) {
    return "snapshot";
  }
  return isAssertion(callee) ? "assertion" : undefined;
};
