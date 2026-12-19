import { Schema } from "effect";

const Count = Schema.Natural;
const Share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

export const TypeScriptThresholds = Schema.Struct({
  complexityBands: Schema.Array(Count),
  complexityLimit: Count,
  lengthBands: Schema.Array(Count),
  maxParameters: Count,
  assertionBands: Schema.Array(Count),
  hotspotQuantile: Share,
  hotspotMinComplexity: Count,
  hotspotMinRevisions: Count,
  maxSourceCharacters: Count,
  minifiedMeanLineLength: Count,
  imports: Schema.Struct({
    instabilityGap: Schema.Finite,
    minEdges: Count,
  }),
});
