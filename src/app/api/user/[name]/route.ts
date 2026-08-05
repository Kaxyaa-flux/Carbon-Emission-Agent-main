import { NextRequest, NextResponse } from "next/server";
import { getUserHistory } from "@/lib/googleSheets";
import { calculateEmissions } from "@/lib/emissions";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const decodedName = decodeURIComponent(name);
    const history = await getUserHistory(decodedName);

    const withCalculations = history.map((row) => ({
      ...row,
      result: calculateEmissions({
        name: row.name,
        electricityKwh: row.electricityKwh,
        carTravelKm: row.carTravelKm,
        bikeTravelKm: row.bikeTravelKm,
        flightDistanceKm: row.flightDistanceKm,
        lpgUsageKg: row.lpgUsageKg,
      }),
    }));

    return NextResponse.json({ name: decodedName, history: withCalculations });
  } catch (err: any) {
    console.error("[/api/user/[name]] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch user history." },
      { status: 500 }
    );
  }
}
