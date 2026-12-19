import type { HistoryFacts } from "../typescript/history-facts.js";
import type { RepositoryFacts } from "./gather.js";

export type ReportFacts = RepositoryFacts & {
  readonly historyFacts?: HistoryFacts | undefined;
};
