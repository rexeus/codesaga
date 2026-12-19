export const histogram = (
  values: ReadonlyArray<number>,
  edges: ReadonlyArray<number>,
): ReadonlyArray<number> => {
  const counts = [...edges, Infinity].map(() => 0);
  for (const value of values) {
    const found = edges.findIndex((edge) => value < edge);
    const slot = found === -1 ? edges.length : found;
    counts[slot] = (counts[slot] ?? 0) + 1;
  }
  return counts;
};
