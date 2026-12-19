export type Failure = {
  readonly message: string;
  readonly exitCode: number;
  readonly resultPrinted?: boolean;
};

export const UNEXPECTED = 1;
export const USAGE = 2;
export const NOT_A_REPOSITORY = 3;
export const NOTHING_MATCHED = 4;
export const GATES_FAILED = 5;
