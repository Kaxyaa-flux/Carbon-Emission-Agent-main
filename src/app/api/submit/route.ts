import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateEmissions } from "@/lib/emissions";
import { appendSubmission } from "@/lib/googleSheets";
import { runAnalysisGraph } from "@/lib/langgraph/analysisGraph";
import { SubmitResponse } from "@/lib/types";

const SubmissionSchema = z.object({
  name: z.string().min(1, "Name is required"),
  electricityKwh: z.coerce.number().min(0),
  carTravelKm: z.coerce.number().min(0),
  bikeTravelKm: z.coerce.number().min(0),
  flightDistanceKm: z.coerce.number().min(0),
  lpgUsageKg: z.coerce.number().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const timestamp = new Date().toISOString();

    // 1. Run the LangGraph workflow: compare to previous record + generate suggestions.
    //    (This reads the user's prior rows BEFORE we append the new one.)
    const { comparison, suggestions } = await runAnalysisGraph(input);

    // 2. Persist the new submission to Google Sheets.
    const currentResult = calculateEmissions(input);
    await appendSubmission(input, currentResult, timestamp);

    const response: SubmitResponse = {
      name: input.name,
      timestamp,
      comparison,
      suggestions,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (err: any) {
    console.error("[/api/submit] error:", err);
    return NextResponse.json(
      { error: err.message || "Something went wrong while processing the submission." },
      { status: 500 }
    );
  }
}
