import { NextResponse, NextRequest } from "next/server";
import { getDynamicTabRows, writeAiSummary } from "@/lib/googleSheets";
import { generateAiSummary } from "@/lib/langgraph/summaryAgent";

export async function POST(req: NextRequest) {
  try {
    const { dataset } = await req.json().catch(() => ({ dataset: "secondary" }));
    
    let targetTabName: string | undefined;
    if (dataset === "main") {
      targetTabName = process.env.GOOGLE_SHEET_TAB_NAME || "Submissions";
    } else {
      targetTabName = process.env.GOOGLE_SUMMARY_TAB_NAME;
    }

    if (!targetTabName) {
      throw new Error(`Target tab name for dataset '${dataset}' is not configured.`);
    }

    const rows = await getDynamicTabRows(targetTabName);
    let processedCount = 0;
    let skippedCount = 0;

    for (const row of rows) {
      // Look for any variation of "AI_Summary" in the row's keys
      const summaryKey = Object.keys(row.data).find(
        k => k.toLowerCase().replace(/[_ ]/g, "") === "aisummary"
      );

      // If it exists and has content, skip
      if (summaryKey && row.data[summaryKey] && row.data[summaryKey].trim() !== "") {
        skippedCount++;
        continue;
      }

      // Generate and write
      const summaryText = await generateAiSummary(row.data);
      await writeAiSummary(targetTabName, row.rowIndex, summaryText);
      processedCount++;
      
      // Small delay to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    return NextResponse.json(
      { processedCount, skippedCount, totalRows: rows.length },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("[/api/summary/generate] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to generate AI summaries." },
      { status: 500 }
    );
  }
}
