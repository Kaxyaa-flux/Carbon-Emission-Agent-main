import { NextRequest, NextResponse } from "next/server";
import { compareLatestFromSheet } from "@/lib/langgraph/analysisGraph";

export async function GET(
  req: NextRequest,
  // Note: in Next.js 15, route segment params are typically awaited.
  // Using `{ params }` safely for Next.js app router.
  context: { params: Promise<{ name: string }> }
) {
  try {
    const { name: encodedName } = await context.params;
    const name = decodeURIComponent(encodedName);

    const result = await compareLatestFromSheet(name);

    if (!result) {
      return NextResponse.json(
        { error: "No records found for this user in the sheet." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        name,
        timestamp: result.timestamp,
        comparison: result.comparison,
        suggestions: result.suggestions,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("[/api/sheet/sync/[name]] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to sync user data from Sheet." },
      { status: 500 }
    );
  }
}
