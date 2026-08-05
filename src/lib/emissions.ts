import { CategoryBreakdown, EmissionResult, SubmissionInput } from "./types";

/**
 * Emission factors expressed in kg CO2e per unit.
 * Defaults use commonly cited India-grid / IPCC-derived averages.
 * Adjust these to match the factors your assignment/dataset expects —
 * they are the only numbers you should need to change for a different region.
 */
export const EMISSION_FACTORS = {
  electricityKwh: 0.82, // kg CO2e per kWh (India grid average)
  carTravelKm: 0.192, // kg CO2e per km (average petrol car)
  bikeTravelKm: 0.103, // kg CO2e per km (average petrol two-wheeler)
  flightDistanceKm: 0.255, // kg CO2e per km (domestic flight, economy)
  lpgUsageKg: 2.983, // kg CO2e per kg of LPG burned
} as const;

const LABELS: Record<keyof typeof EMISSION_FACTORS, { label: string; unit: string }> = {
  electricityKwh: { label: "Electricity", unit: "kWh" },
  carTravelKm: { label: "Car Travel", unit: "km" },
  bikeTravelKm: { label: "Bike Travel", unit: "km" },
  flightDistanceKm: { label: "Flight Distance", unit: "km" },
  lpgUsageKg: { label: "LPG Usage", unit: "kg" },
};

export function calculateEmissions(input: SubmissionInput): EmissionResult {
  const raw: Record<keyof typeof EMISSION_FACTORS, number> = {
    electricityKwh: input.electricityKwh,
    carTravelKm: input.carTravelKm,
    bikeTravelKm: input.bikeTravelKm,
    flightDistanceKm: input.flightDistanceKm,
    lpgUsageKg: input.lpgUsageKg,
  };

  const breakdown: CategoryBreakdown[] = (
    Object.keys(EMISSION_FACTORS) as (keyof typeof EMISSION_FACTORS)[]
  ).map((key) => {
    const value = raw[key] ?? 0;
    const emissionKg = value * EMISSION_FACTORS[key];
    return {
      category: mapCategoryKey(key),
      label: LABELS[key].label,
      rawValue: value,
      unit: LABELS[key].unit,
      emissionKg: round2(emissionKg),
      percentOfTotal: 0, // filled in after total is known
    };
  });

  const totalEmissionKg = round2(breakdown.reduce((sum, b) => sum + b.emissionKg, 0));

  const withPercent = breakdown.map((b) => ({
    ...b,
    percentOfTotal: totalEmissionKg > 0 ? round1((b.emissionKg / totalEmissionKg) * 100) : 0,
  }));

  const dominantCategory = withPercent.reduce((max, b) =>
    b.emissionKg > max.emissionKg ? b : max
  , withPercent[0]);

  return {
    totalEmissionKg,
    breakdown: withPercent,
    dominantCategory,
  };
}

function mapCategoryKey(
  key: keyof typeof EMISSION_FACTORS
): CategoryBreakdown["category"] {
  const map: Record<keyof typeof EMISSION_FACTORS, CategoryBreakdown["category"]> = {
    electricityKwh: "electricity",
    carTravelKm: "carTravel",
    bikeTravelKm: "bikeTravel",
    flightDistanceKm: "flight",
    lpgUsageKg: "lpg",
  };
  return map[key];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Rule-based reduction suggestions, generated per dominant category.
 * The LangGraph agent also generates natural-language suggestions,
 * but these act as a reliable fallback if the LLM call fails.
 */
export function fallbackSuggestions(result: EmissionResult): string[] {
  const tips: Record<CategoryBreakdown["category"], string[]> = {
    electricity: [
      "Switch to LED lighting and energy-efficient (5-star rated) appliances.",
      "Unplug devices on standby — phantom load adds up over a month.",
    ],
    carTravel: [
      "Carpool or use public transport for routine commutes.",
      "Combine errands into a single trip to cut total distance driven.",
    ],
    bikeTravel: [
      "For short distances under 2 km, consider walking or cycling instead.",
    ],
    flight: [
      "Choose direct flights where possible — takeoff/landing is the most emission-intensive phase.",
      "Offset unavoidable flights through a verified carbon offset program.",
    ],
    lpg: [
      "Use pressure cookers to reduce cooking time and gas consumption.",
      "Get your LPG stove serviced regularly for efficient combustion.",
    ],
  };

  return tips[result.dominantCategory.category];
}
