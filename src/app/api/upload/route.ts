import { NextRequest, NextResponse } from "next/server";
import { parseSubmissionsCsv } from "@/lib/csv";
import { runBatchAnalysis } from "@/lib/langgraph/batchAnalysis";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const csvText = await file.text();
    const inputs = parseSubmissionsCsv(csvText);

    if (inputs.length === 0) {
      return NextResponse.json({ error: "The uploaded CSV contained no valid data rows." }, { status: 400 });
    }

    const results = await runBatchAnalysis(inputs);

    return NextResponse.json({
      results,
      rowCount: results.length,
    }, { status: 200 });

  } catch (err: any) {
    console.error("[/api/upload] error:", err);
    return NextResponse.json(
      { error: err.message || "Something went wrong while processing the CSV." },
      { status: 500 }
    );
  }
}
