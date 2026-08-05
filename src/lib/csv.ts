import Papa from "papaparse";
import { SubmissionInput } from "./types";

/**
 * Normalizes a CSV header to match our known SubmissionInput keys.
 * Removes spaces, parentheses, underscores, and makes it case-insensitive.
 * Maps variations like "Electricity (kWh)", "electricity_kwh" to "electricityKwh".
 */
function normalizeHeader(header: string): string {
  const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  
  if (normalized.includes("name")) return "name";
  if (normalized.includes("electricity")) return "electricityKwh";
  if (normalized.includes("car")) return "carTravelKm";
  if (normalized.includes("bike")) return "bikeTravelKm";
  if (normalized.includes("flight")) return "flightDistanceKm";
  if (normalized.includes("lpg")) return "lpgUsageKg";
  
  return header;
}

export function parseSubmissionsCsv(csvText: string): SubmissionInput[] {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => normalizeHeader(header),
  });

  if (parsed.errors.length > 0) {
    throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
  }

  const results: SubmissionInput[] = [];

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    
    // Check for fully empty rows (sometimes not caught by skipEmptyLines if it has trailing spaces)
    const allValues = Object.values(row).join("").trim();
    if (!allValues) continue;

    if (!row.name || !row.name.trim()) {
      throw new Error(`Row ${i + 1} (1-indexed based on data rows) is missing a name.`);
    }

    const electricityKwh = Number(row.electricityKwh) || 0;
    const carTravelKm = Number(row.carTravelKm) || 0;
    const bikeTravelKm = Number(row.bikeTravelKm) || 0;
    const flightDistanceKm = Number(row.flightDistanceKm) || 0;
    const lpgUsageKg = Number(row.lpgUsageKg) || 0;

    results.push({
      name: row.name.trim(),
      electricityKwh,
      carTravelKm,
      bikeTravelKm,
      flightDistanceKm,
      lpgUsageKg,
    });
  }

  return results;
}
