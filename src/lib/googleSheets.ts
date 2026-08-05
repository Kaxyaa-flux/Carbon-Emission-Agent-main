import { google } from "googleapis";
import { EmissionResult, SheetRow, SubmissionInput } from "./types";
import { supabase } from "./supabase";

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const TAB_NAME = process.env.GOOGLE_SHEET_TAB_NAME || "Submissions";
const USE_SUPABASE = !!(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL);

// Columns, in order, as they appear in the sheet.
const HEADER_ROW = [
  "Timestamp",
  "Name",
  "Electricity (kWh)",
  "Car Travel (km)",
  "Bike Travel (km)",
  "Flight Distance (km)",
  "LPG Usage (kg)",
  "Total Emission (kg CO2e)",
];

function getAuthClient() {
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !key) {
    throw new Error(
      "Missing GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY. Check your .env.local file — see README.md."
    );
  }

  return new google.auth.JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

function getSheetsClient() {
  const auth = getAuthClient();
  return google.sheets({ version: "v4", auth });
}

/**
 * Ensures the target tab exists and has a header row.
 * Safe to call on every request — it's a cheap check.
 */
export async function ensureSheetReady(): Promise<void> {
  if (USE_SUPABASE) {
    // For Supabase there's nothing to do at runtime; user should run the SQL to create tables.
    return;
  }

  if (!SHEET_ID) {
    throw new Error("Missing GOOGLE_SHEET_ID. Check your .env.local file — see README.md.");
  }
  const sheets = getSheetsClient();

  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const tabExists = meta.data.sheets?.some(
    (s) => s.properties?.title === TAB_NAME
  );

  if (!tabExists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID,
      requestBody: {
        requests: [{ addSheet: { properties: { title: TAB_NAME } } }],
      },
    });
  }

  const existing = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${TAB_NAME}!A1:H1`,
  });

  if (!existing.data.values || existing.data.values.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: `${TAB_NAME}!A1:H1`,
      valueInputOption: "RAW",
      requestBody: { values: [HEADER_ROW] },
    });
  }
}

/** Ensures a specific tab exists */
export async function ensureSpecificSheetReady(tabName: string): Promise<void> {
  if (USE_SUPABASE) return;
  if (!tabName || !SHEET_ID) return;

  const sheets = getSheetsClient();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID });
  const tabExists = meta.data.sheets?.some(
    (s) => s.properties?.title === tabName
  );

  if (!tabExists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SHEET_ID,
      requestBody: {
        requests: [{ addSheet: { properties: { title: tabName } } }],
      },
    });
  }
}

/** Appends one new submission row to the sheet or Supabase. */
export async function appendSubmission(
  input: SubmissionInput,
  result: EmissionResult,
  timestamp: string
): Promise<void> {
  if (USE_SUPABASE && supabase) {
    await supabase.from("submissions").insert({
      timestamp,
      name: input.name,
      electricity_kwh: input.electricityKwh,
      car_travel_km: input.carTravelKm,
      bike_travel_km: input.bikeTravelKm,
      flight_distance_km: input.flightDistanceKm,
      lpg_usage_kg: input.lpgUsageKg,
      total_emission_kg: result.totalEmissionKg,
    });
    return;
  }

  const sheets = getSheetsClient();
  await ensureSheetReady();

  const row = [
    timestamp,
    input.name,
    input.electricityKwh,
    input.carTravelKm,
    input.bikeTravelKm,
    input.flightDistanceKm,
    input.lpgUsageKg,
    result.totalEmissionKg,
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID!,
    range: `${TAB_NAME}!A:H`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });
}

/** Appends multiple submission rows to Supabase or the sheet in a single batch. */
export async function appendSubmissionsBatch(
  rows: { input: SubmissionInput; result: EmissionResult; timestamp: string }[]
): Promise<void> {
  if (rows.length === 0) return;

  if (USE_SUPABASE && supabase) {
    const payload = rows.map(({ input, result, timestamp }) => ({
      timestamp,
      name: input.name,
      electricity_kwh: input.electricityKwh,
      car_travel_km: input.carTravelKm,
      bike_travel_km: input.bikeTravelKm,
      flight_distance_km: input.flightDistanceKm,
      lpg_usage_kg: input.lpgUsageKg,
      total_emission_kg: result.totalEmissionKg,
    }));
    await supabase.from("submissions").insert(payload);
    return;
  }

  const sheets = getSheetsClient();
  await ensureSheetReady();

  const values = rows.map(({ input, result, timestamp }) => [
    timestamp,
    input.name,
    input.electricityKwh,
    input.carTravelKm,
    input.bikeTravelKm,
    input.flightDistanceKm,
    input.lpgUsageKg,
    result.totalEmissionKg,
  ]);

  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID!,
    range: `${TAB_NAME}!A:H`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values },
  });
}

/** Fetches every past submission row for a given user, oldest first. */
export async function getUserHistory(name: string): Promise<SheetRow[]> {
  if (USE_SUPABASE && supabase) {
    const { data } = await supabase
      .from("submissions")
      .select("timestamp,name,electricity_kwh,car_travel_km,bike_travel_km,flight_distance_km,lpg_usage_kg,total_emission_kg")
      .ilike("name", name)
      .order("timestamp", { ascending: true });

    return (data || []).map((r: any): SheetRow => ({
      timestamp: r.timestamp,
      name: r.name,
      electricityKwh: Number(r.electricity_kwh) || 0,
      carTravelKm: Number(r.car_travel_km) || 0,
      bikeTravelKm: Number(r.bike_travel_km) || 0,
      flightDistanceKm: Number(r.flight_distance_km) || 0,
      lpgUsageKg: Number(r.lpg_usage_kg) || 0,
      totalEmissionKg: Number(r.total_emission_kg) || 0,
    }));
  }

  const sheets = getSheetsClient();
  await ensureSheetReady();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID!,
    range: `${TAB_NAME}!A2:H`,
  });

  const rows = res.data.values || [];

  return rows
    .filter((r) => (r[1] || "").trim().toLowerCase() === name.trim().toLowerCase())
    .map(
      (r): SheetRow => ({
        timestamp: r[0],
        name: r[1],
        electricityKwh: Number(r[2]) || 0,
        carTravelKm: Number(r[3]) || 0,
        bikeTravelKm: Number(r[4]) || 0,
        flightDistanceKm: Number(r[5]) || 0,
        lpgUsageKg: Number(r[6]) || 0,
        totalEmissionKg: Number(r[7]) || 0,
      })
    );
}

/** Returns the most recent submission for a user before the current one, or null. */
export async function getMostRecentPrevious(name: string): Promise<SheetRow | null> {
  const history = await getUserHistory(name);
  if (history.length === 0) return null;
  return history[history.length - 1];
}

/** Fetches all unique user names from the sheet, alphabetically sorted. */
export async function getAllUserNames(): Promise<string[]> {
  if (USE_SUPABASE && supabase) {
    const { data } = await supabase.from("submissions").select("name");
    const nameMap = new Map<string, string>();
    for (const row of data || []) {
      const name = row.name;
      if (!name) continue;
      const trimmed = name.trim();
      const lower = trimmed.toLowerCase();
      if (!nameMap.has(lower)) nameMap.set(lower, trimmed);
    }
    return Array.from(nameMap.values()).sort((a, b) => a.localeCompare(b));
  }

  const sheets = getSheetsClient();
  await ensureSheetReady();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID!,
    range: `${TAB_NAME}!B2:B`,
  });

  const rows = res.data.values || [];
  
  const nameMap = new Map<string, string>();
  for (const row of rows) {
    const name = row[0];
    if (name && name.trim()) {
      const trimmed = name.trim();
      const lower = trimmed.toLowerCase();
      // Keep the casing of the first occurrence
      if (!nameMap.has(lower)) {
        nameMap.set(lower, trimmed);
      }
    }
  }

  const uniqueNames = Array.from(nameMap.values());
  return uniqueNames.sort((a, b) => a.localeCompare(b));
}

// ---------------------------------------------------------------------------
// AI Summaries logic
// ---------------------------------------------------------------------------

const cachedSummaryColumnLetters = new Map<string, string>();

function colIndexToLetter(index: number): string {
  let letter = "";
  let temp = index;
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

export async function getDynamicTabRows(tabName: string): Promise<{ rowIndex: number; data: Record<string, string> }[]> {
  if (!tabName) {
    throw new Error("Tab name must be provided to getDynamicTabRows.");
  }

  if (USE_SUPABASE && supabase) {
    // Map tabName to a table name (simple sanitization)
    const table = tabName.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase();
    const { data } = await supabase.from(table).select("*");
    if (!data) return [];
    return (data as any[]).map((row, idx) => ({ rowIndex: idx + 1, data: row }));
  }

  await ensureSpecificSheetReady(tabName);

  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID!,
    range: tabName,
  });

  const rows = res.data.values || [];
  if (rows.length === 0) return [];

  const headers = rows[0].map(h => h.trim());
  const results: { rowIndex: number; data: Record<string, string> }[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    // Skip rows where every value is empty
    if (!row.some(val => val && val.trim() !== "")) continue;

    const data: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      if (headers[j]) {
        // Map to original header name
        data[headers[j]] = row[j] || "";
      }
    }
    
    // rowIndex is 1-based, and rows is 0-based index + 1 for A1 notation
    results.push({ rowIndex: i + 1, data });
  }

  return results;
}

async function getOrAddSummaryColumnLetter(tabName: string): Promise<string> {
  const cached = cachedSummaryColumnLetters.get(tabName);
  if (cached) return cached;

  if (!tabName) {
    throw new Error("Tab name must be provided to getOrAddSummaryColumnLetter.");
  }

  if (USE_SUPABASE) {
    // Not applicable for Supabase-backed tables
    return "ai_summary";
  }

  await ensureSpecificSheetReady(tabName);

  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID!,
    range: `${tabName}!1:1`,
  });

  const headers = res.data.values?.[0] || [];
  
  // Find AI_Summary case-insensitive, ignoring spacing/underscores
  const matchStr = "aisummary";
  let colIndex = headers.findIndex((h: string) => h.toLowerCase().replace(/[_ ]/g, "") === matchStr);

  let letter: string;
  if (colIndex === -1) {
    // Column doesn't exist, append it at the end
    colIndex = headers.length;
    letter = colIndexToLetter(colIndex);
    
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID!,
      range: `${tabName}!${letter}1`,
      valueInputOption: "RAW",
      requestBody: { values: [["AI_Summary"]] },
    });
    cachedSummaryColumnLetters.set(tabName, letter);
  } else {
    letter = colIndexToLetter(colIndex);
    cachedSummaryColumnLetters.set(tabName, letter);
  }

  return letter;
}

export async function writeAiSummary(tabName: string, rowIndex: number, summaryText: string): Promise<void> {
  if (!tabName) {
    throw new Error("Tab name must be provided to writeAiSummary.");
  }

  if (USE_SUPABASE && supabase) {
    const table = tabName.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase();
    // upsert by rowIndex (assumes a column row_index exists)
    await supabase.from(table).upsert({ row_index: rowIndex, ai_summary: summaryText }, { onConflict: "row_index" });
    return;
  }

  const colLetter = await getOrAddSummaryColumnLetter(tabName);
  const sheets = getSheetsClient();

  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID!,
    range: `${tabName}!${colLetter}${rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [[summaryText]] },
  });
}
