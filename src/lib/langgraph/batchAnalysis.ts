import { SubmissionInput, ComparisonResult, SubmitResponse, EmissionResult } from "../types";
import { calculateEmissions, fallbackSuggestions } from "../emissions";
import { appendSubmissionsBatch, getMostRecentPrevious, SheetRow } from "../googleSheets";

/**
 * Runs bulk analysis on an array of submissions from a CSV upload.
 * Instead of making individual LLM calls per row, we use the fallback suggestions
 * to avoid rate limits and slow processing times for large datasets.
 */
export async function runBatchAnalysis(inputs: SubmissionInput[]): Promise<SubmitResponse[]> {
  const timestamp = new Date().toISOString();
  
  // Track the most recent computed result per user within this CSV batch
  const inMemoryLatest = new Map<string, EmissionResult>();
  
  // Cache of the previous row from Google Sheets to avoid redundant fetches per unique user
  const dbPreviousCache = new Map<string, SheetRow | null>();
  
  const results: SubmitResponse[] = [];
  const rowsToAppend: { input: SubmissionInput; result: EmissionResult; timestamp: string }[] = [];

  for (const input of inputs) {
    const current = calculateEmissions(input);
    const nameLower = input.name.trim().toLowerCase();

    // 1. Determine the previous result to compare against
    let previousResult: EmissionResult | null = null;
    let previousTimestamp: string | null = null;

    if (inMemoryLatest.has(nameLower)) {
      // Use the most recent record processed in this same CSV
      previousResult = inMemoryLatest.get(nameLower)!;
      previousTimestamp = timestamp; // All batch items share the same timestamp for simplicity
    } else {
      // First time seeing this name in the CSV, check Sheets
      if (!dbPreviousCache.has(nameLower)) {
        const row = await getMostRecentPrevious(input.name);
        dbPreviousCache.set(nameLower, row);
      }
      const prevRow = dbPreviousCache.get(nameLower);
      if (prevRow) {
        previousResult = calculateEmissions({
          name: prevRow.name,
          electricityKwh: prevRow.electricityKwh,
          carTravelKm: prevRow.carTravelKm,
          bikeTravelKm: prevRow.bikeTravelKm,
          flightDistanceKm: prevRow.flightDistanceKm,
          lpgUsageKg: prevRow.lpgUsageKg,
        });
        previousTimestamp = prevRow.timestamp;
      }
    }

    // 2. Compute comparison metrics
    let comparison: ComparisonResult;
    
    if (!previousResult) {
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
      const deltaKg = Math.round((current.totalEmissionKg - previousResult.totalEmissionKg) * 100) / 100;
      const deltaPercent =
        previousResult.totalEmissionKg > 0
          ? Math.round((deltaKg / previousResult.totalEmissionKg) * 1000) / 10
          : null;

      comparison = {
        isFirstSubmission: false,
        current,
        previous: previousResult,
        previousTimestamp,
        deltaKg,
        deltaPercent,
        trend: deltaKg > 0 ? "up" : deltaKg < 0 ? "down" : "same",
      };
    }

    // 3. Generate suggestions (rule-based to keep bulk uploads fast)
    const suggestions = fallbackSuggestions(current);

    // 4. Record state for subsequent rows in this CSV
    inMemoryLatest.set(nameLower, current);
    
    results.push({
      name: input.name,
      timestamp,
      comparison,
      suggestions,
    });
    
    rowsToAppend.push({ input, result: current, timestamp });
  }

  // 5. Append everything to Sheets in one batched call
  await appendSubmissionsBatch(rowsToAppend);

  return results;
}
