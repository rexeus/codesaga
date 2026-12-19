import type { Node, TSType } from "@oxc-project/types";

const anyKeywordOf = (type: TSType): Node | undefined => {
  if (type.type === "TSAnyKeyword") {
    return type;
  }
  if (type.type === "TSArrayType") {
    return anyKeywordOf(type.elementType) === undefined
      ? undefined
      : type.elementType;
  }
  const isArrayReference =
    type.type === "TSTypeReference" &&
    type.typeName.type === "Identifier" &&
    (type.typeName.name === "Array" || type.typeName.name === "ReadonlyArray");
  const argument = isArrayReference ? type.typeArguments?.params[0] : undefined;
  return argument?.type === "TSAnyKeyword" ? argument : undefined;
};

export const benignAnyOf = (
  type: TSType | null | undefined,
  benign: WeakSet<Node>,
): void => {
  const keyword =
    type === null || type === undefined ? undefined : anyKeywordOf(type);
  if (keyword !== undefined) {
    benign.add(keyword);
  }
};
