export const COMPLEXITY_EDGES: ReadonlyArray<number> = [5, 10, 15, 25];

/** Sonar's default per-function limit of cognitive complexity (`eslint-plugin-sonarjs`). */
export const COMPLEXITY_LIMIT = 15;

export const LENGTH_EDGES: ReadonlyArray<number> = [16, 31, 61];

export const MAX_PARAMETERS = 4;

export const NOTABLE_MIN_COMPLEXITY = 3;

export const MAX_NOTABLE_PER_FILE = 40;

export const TOP_FUNCTIONS = 5;

export const HOTSPOT_MIN_COMPLEXITY = 10;

export const HOTSPOT_MIN_REVISIONS = 2;

export const HOTSPOT_QUANTILE = 0.9;

export const MAX_HOTSPOTS = 5;
