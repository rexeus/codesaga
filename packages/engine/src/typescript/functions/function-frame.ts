// A function scores from its own body: the structures of the functions nested in it are theirs, and an enclosing function adds no nesting, as eslint-plugin-sonarjs reports each function.

export type Frame = {
  readonly name: string;
  readonly bindings: ReadonlyArray<string>;
  readonly declared: () => ReadonlySet<string>;
  readonly method: string | undefined;
  readonly start: number;
  readonly end: number;
  readonly parameters: number;
  readonly children: Frame[];
  nesting: number;
  complexity: number;
  depth: number;
  recursive: boolean;
};

export const newFrame = (
  identity: Pick<
    Frame,
    "name" | "bindings" | "declared" | "method" | "start" | "end" | "parameters"
  >,
): Frame => ({
  ...identity,
  children: [],
  nesting: 0,
  complexity: 0,
  depth: 0,
  recursive: false,
});

export const countStructure = (frame: Frame): void => {
  frame.complexity += 1 + frame.nesting;
  frame.depth = Math.max(frame.depth, frame.nesting + 1);
};
