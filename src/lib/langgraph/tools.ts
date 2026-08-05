import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getUserHistory } from "../googleSheets";
import { calculateEmissions } from "../emissions";

/**
 * Tool the chat agent calls to look up a user's real submission history
 * from Google Sheets, instead of relying on whatever the user typed in chat.
 */
export const getUserEmissionDataTool = tool(
  async ({ name }: { name: string }) => {
    const history = await getUserHistory(name);

    if (history.length === 0) {
      return JSON.stringify({
        found: false,
        message: `No submissions found for "${name}" yet.`,
      });
    }

    const withCalculations = history.map((row) => {
      const result = calculateEmissions({
        name: row.name,
        electricityKwh: row.electricityKwh,
        carTravelKm: row.carTravelKm,
        bikeTravelKm: row.bikeTravelKm,
        flightDistanceKm: row.flightDistanceKm,
        lpgUsageKg: row.lpgUsageKg,
      });
      return {
        timestamp: row.timestamp,
        totalEmissionKg: result.totalEmissionKg,
        breakdown: result.breakdown.map((b) => ({
          category: b.label,
          emissionKg: b.emissionKg,
          percentOfTotal: b.percentOfTotal,
        })),
        dominantCategory: result.dominantCategory.label,
      };
    });

    const latest = withCalculations[withCalculations.length - 1];
    const previous =
      withCalculations.length > 1
        ? withCalculations[withCalculations.length - 2]
        : null;

    return JSON.stringify({
      found: true,
      submissionCount: withCalculations.length,
      latest,
      previous,
      fullHistory: withCalculations,
    });
  },
  {
    name: "get_user_emission_data",
    description:
      "Fetch a user's carbon emission submission history (latest, previous, and full history with category breakdowns) from Google Sheets. Always call this before answering questions about a specific user's emissions.",
    schema: z.object({
      name: z.string().describe("The name of the user to look up"),
    }),
  }
);
