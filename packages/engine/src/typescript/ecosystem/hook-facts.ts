import { identifierName } from "../node-guards.js";
import type { FactsCollector } from "../parsed-source.js";
import { onNodes } from "../walk.js";

export type EcosystemFacts = {
  readonly hookCalls: number;
};

const HOOK_NAME = /^use[A-Z0-9]/u;

export const ecosystemCollector = (): FactsCollector<EcosystemFacts> => {
  let hookCalls = 0;
  return {
    enter: onNodes({
      CallExpression: ({ callee }) => {
        const name =
          callee.type === "MemberExpression" &&
          !callee.computed &&
          identifierName(callee.object) === "React"
            ? identifierName(callee.property)
            : identifierName(callee);
        hookCalls += name !== undefined && HOOK_NAME.test(name) ? 1 : 0;
      },
    }),
    finish: () => ({ hookCalls }),
  };
};
