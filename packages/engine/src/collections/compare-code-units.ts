export const compareCodeUnits = (left: string, right: string): number =>
  Number(left > right) - Number(left < right);
