import { Schema } from "effect";

const Count = Schema.Natural;

export const AutomationTotals = Schema.Struct({
  human: Count,
  agentAssisted: Count,
  agent: Count,
  bot: Count,
});
