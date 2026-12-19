const MIN_INDENT_UNIT = 2;
const MAX_INDENT_UNIT = 8;
const FALLBACK_INDENT_UNIT = 4;

export const detectIndentUnit = (leadingSpaces: ArrayLike<number>): number => {
  const counts = new Map<number, number>();
  for (let index = 1; index < leadingSpaces.length; index++) {
    const delta = (leadingSpaces[index] ?? 0) - (leadingSpaces[index - 1] ?? 0);
    if (delta > 0) {
      counts.set(delta, (counts.get(delta) ?? 0) + 1);
    }
  }
  const [mostCommon] = [...counts].toSorted(
    ([deltaA, countA], [deltaB, countB]) => countB - countA || deltaA - deltaB,
  );
  const unit = mostCommon === undefined ? FALLBACK_INDENT_UNIT : mostCommon[0];
  return Math.min(MAX_INDENT_UNIT, Math.max(MIN_INDENT_UNIT, unit));
};

export const levelOf = (tabs: number, spaces: number, unit: number): number =>
  Math.floor(spaces / unit) + tabs;
