import { StateGraph, END, START } from "@langchain/langgraph";
import { ChatGroq } from "@langchain/groq";
import { AnalysisState, AnalysisStateType } from "./state";
import { calculateEmissions, fallbackSuggestions } from "../emissions";
import { getMostRecentPrevious, getUserHistory } from "../googleSheets";
import { ComparisonResult } from "../types";

function getModel() {
  return new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    temperature: 0.4,
  });
}

/**
 * Node 1: compare the new submission against the user's most recent
 * previous record (if one exists) and compute the delta.
 */
async function compareNode(state: AnalysisStateType): Promise<Partial<AnalysisStateType>> {
  const current = calculateEmissions(state.input);
  const previousRow = await getMostRecentPrevious(state.input.name);

  if (!previousRow) {
    const comparison: ComparisonResult = {
      isFirstSubmission: true,
      current,
      previous: null,
      previousTimestamp: null,
      deltaKg: null,
      deltaPercent: null,
      trend: null,
    };
    return { comparison };
  }

  const previous = calculateEmissions({
    name: previousRow.name,
    electricityKwh: previousRow.electricityKwh,
    carTravelKm: previousRow.carTravelKm,
    bikeTravelKm: previousRow.bikeTravelKm,
    flightDistanceKm: previousRow.flightDistanceKm,
    lpgUsageKg: previousRow.lpgUsageKg,
  });

  const deltaKg = Math.round((current.totalEmissionKg - previous.totalEmissionKg) * 100) / 100;
  const deltaPercent =
    previous.totalEmissionKg > 0
      ? Math.round((deltaKg / previous.totalEmissionKg) * 1000) / 10
      : null;

  const comparison: ComparisonResult = {
    isFirstSubmission: false,
    current,
    previous,
    previousTimestamp: previousRow.timestamp,
    deltaKg,
    deltaPercent,
    trend: deltaKg > 0 ? "up" : deltaKg < 0 ? "down" : "same",
  };

  return { comparison };
}

/**
 * Node 2: ask the LLM for 2-3 short, specific reduction suggestions based
 * on the dominant emission category and the trend. Falls back to
 * rule-based tips if the LLM call is unavailable or fails.
 */
async function generateSuggestions(comparison: ComparisonResult, name: string): Promise<string[]> {
  const { current, trend, deltaPercent } = comparison;

  try {
    const model = getModel();
    const trendLine = comparison.isFirstSubmission
      ? "This is the user's first submission, so there is no trend yet."
      : `Compared to their previous submission, emissions went ${trend} by ${Math.abs(
          deltaPercent ?? 0
        )}%.`;

    const prompt = `You are a carbon footprint advisor. A user named ${name} just logged their activity.
Total emissions: ${current.totalEmissionKg} kg CO2e.
Category breakdown: ${current.breakdown
      .map((b) => `${b.label}: ${b.emissionKg} kg (${b.percentOfTotal}%)`)
      .join(", ")}.
Dominant category: ${current.dominantCategory.label}.
${trendLine}

Give exactly 3 short, specific, actionable suggestions to reduce their emissions, prioritized by impact.
Return ONLY a JSON array of 3 strings, nothing else. No markdown, no preamble.`;

    const response = await model.invoke(prompt);
    const text =
      typeof response.content === "string"
        ? response.content
        : JSON.stringify(response.content);

    const cleaned = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    if (Array.isArray(parsed) && parsed.every((s) => typeof s === "string")) {
      return parsed;
    }
    throw new Error("Unexpected LLM output shape");
  } catch (err) {
    // LLM unavailable or returned something unparsable — fall back gracefully.
    return fallbackSuggestions(current);
  }
}

/**
 * Node 2: ask the LLM for 2-3 short, specific reduction suggestions based
 * on the dominant emission category and the trend. Falls back to
 * rule-based tips if the LLM call is unavailable or fails.
 */
async function suggestNode(state: AnalysisStateType): Promise<Partial<AnalysisStateType>> {
  const suggestions = await generateSuggestions(state.comparison!, state.input.name);
  return { suggestions };
}

let _graph: ReturnType<typeof buildGraph> | null = null;

function buildGraph() {
  const graph = new StateGraph(AnalysisState)
    .addNode("compare", compareNode)
    .addNode("suggest", suggestNode)
    .addEdge(START, "compare")
    .addEdge("compare", "suggest")
    .addEdge("suggest", END);

  return graph.compile();
}

/** Runs the full compare -> suggest workflow for a new submission. */
export async function runAnalysisGraph(input: AnalysisStateType["input"]) {
  if (!_graph) _graph = buildGraph();
  const result = await _graph.invoke({ input });
  return {
    comparison: result.comparison!,
    suggestions: result.suggestions,
  };
}

export async function compareLatestFromSheet(name: string): Promise<{
  comparison: ComparisonResult;
  suggestions: string[];
  timestamp: string;
} | null> {
  const history = await getUserHistory(name);
  
  if (history.length === 0) return null;
  
  const currentRecord = history[history.length - 1];
  const current = calculateEmissions({
    name: currentRecord.name,
    electricityKwh: currentRecord.electricityKwh,
    carTravelKm: currentRecord.carTravelKm,
    bikeTravelKm: currentRecord.bikeTravelKm,
    flightDistanceKm: currentRecord.flightDistanceKm,
    lpgUsageKg: currentRecord.lpgUsageKg,
  });

  let comparison: ComparisonResult;

  if (history.length === 1) {
    comparison = {
      isFirstSubmission: true,
      current,
      previous: null,
      previousTimestamp: null,
      deltaKg: null,
      deltaPercent: null,
      trend: null,
    };
  } else {
    const previousRecord = history[history.length - 2];
    const previous = calculateEmissions({
      name: previousRecord.name,
      electricityKwh: previousRecord.electricityKwh,
      carTravelKm: previousRecord.carTravelKm,
      bikeTravelKm: previousRecord.bikeTravelKm,
      flightDistanceKm: previousRecord.flightDistanceKm,
      lpgUsageKg: previousRecord.lpgUsageKg,
    });

    const deltaKg = Math.round((current.totalEmissionKg - previous.totalEmissionKg) * 100) / 100;
    const deltaPercent =
      previous.totalEmissionKg > 0
        ? Math.round((deltaKg / previous.totalEmissionKg) * 1000) / 10
        : null;

    comparison = {
      isFirstSubmission: false,
      current,
      previous,
      previousTimestamp: previousRecord.timestamp,
      deltaKg,
      deltaPercent,
      trend: deltaKg > 0 ? "up" : deltaKg < 0 ? "down" : "same",
    };
  }

  const suggestions = await generateSuggestions(comparison, name);

  return {
    comparison,
    suggestions,
    timestamp: currentRecord.timestamp,
  };
}
