import { NextResponse } from "next/server";
import { ensureSummarySheetReady } from "@/lib/googleSheets";
import { google } from "googleapis";

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const TAB_NAME = process.env.GOOGLE_SUMMARY_TAB_NAME;

function getAuthClient() {
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !key) {
    throw new Error("Missing credentials");
  }

  return new google.auth.JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

export async function GET() {
  try {
    if (!SHEET_ID || !TAB_NAME) {
      throw new Error("Missing SHEET_ID or TAB_NAME in .env.local");
    }

    await ensureSummarySheetReady();

    const auth = getAuthClient();
    const sheets = google.sheets({ version: "v4", auth });

    const mockData = [
      ["Name", "Car_KM", "Flights", "Waste_KG", "Total_CO2e", "Main_Contributor"],
      ["Alice Smith", "120", "0", "15", "45", "Car Travel"],
      ["Bob Jones", "50", "2", "30", "600", "Flights"],
      ["Charlie Davis", "300", "1", "10", "320", "Car Travel"],
    ];

    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: `${TAB_NAME}!A1:F4`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: mockData },
    });

    return NextResponse.json(
      { message: "Mock data inserted successfully! You can now test the Batch AI Summaries button." },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("[/api/summary/populate] error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to populate." },
      { status: 500 }
    );
  }
}
