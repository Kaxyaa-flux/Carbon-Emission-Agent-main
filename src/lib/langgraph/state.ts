import { Annotation } from "@langchain/langgraph";
import { ComparisonResult, SubmissionInput } from "../types";

/**
 * State that flows through the submission-analysis graph:
 * input -> comparison -> suggestions
 */
export const AnalysisState = Annotation.Root({
  input: Annotation<SubmissionInput>(),
  comparison: Annotation<ComparisonResult | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  suggestions: Annotation<string[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
});

export type AnalysisStateType = typeof AnalysisState.State;
