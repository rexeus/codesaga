import type { AnalyzeOptions } from "../analyze/gather.js";
import type { TempRepository } from "./temp-repository.js";

export const analyzeOptionsFor = (
  repo: Pick<TempRepository, "directory">,
  overrides: Partial<AnalyzeOptions> = {},
): AnalyzeOptions => ({
  cwd: repo.directory,
  include: [],
  exclude: [],
  toolVersion: "0.0.0-test",
  ...overrides,
});
