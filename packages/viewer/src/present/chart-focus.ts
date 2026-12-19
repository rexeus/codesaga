export type Grid = { readonly rows: number; readonly columns: number };

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const moveFocus = (
  index: number,
  { rows, columns }: Grid,
  key: string,
  ctrl = false,
): number | null => {
  const last = rows * columns - 1;
  if (last < 0) {
    return null;
  }
  const current = clamp(index, 0, last);
  const row = Math.floor(current / columns);
  const first = row * columns;
  const targets: Readonly<Record<string, number>> = {
    ArrowLeft: Math.max(first, current - 1),
    ArrowRight: Math.min(first + columns - 1, current + 1),
    ArrowUp: row === 0 ? current : current - columns,
    ArrowDown: row === rows - 1 ? current : current + columns,
    Home: ctrl ? 0 : first,
    End: ctrl ? last : first + columns - 1,
  };
  const target = Object.hasOwn(targets, key) ? targets[key] : undefined;
  return target === undefined || target === index ? null : target;
};

export const resumeCell = (
  visited: number | null,
  cells: number,
  start: number,
): number =>
  visited === null ? start : clamp(visited, 0, Math.max(0, cells - 1));

type Reading = {
  readonly title: string;
  readonly rows: readonly { readonly label: string; readonly value: string }[];
};

export const describeReading = ({ title, rows }: Reading): string =>
  `${title}: ${rows.map(({ value, label }) => `${value} ${label}`).join(", ")}`;
