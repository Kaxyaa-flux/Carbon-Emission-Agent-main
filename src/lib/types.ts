export interface SubmissionInput {
  name: string;
  electricityKwh: number;
  carTravelKm: number;
  bikeTravelKm: number;
  flightDistanceKm: number;
  lpgUsageKg: number;
}

export interface CategoryBreakdown {
  category: "electricity" | "carTravel" | "bikeTravel" | "flight" | "lpg";
  label: string;
  rawValue: number;
  unit: string;
  emissionKg: number;
  percentOfTotal: number;
}

export interface EmissionResult {
  totalEmissionKg: number;
  breakdown: CategoryBreakdown[];
  dominantCategory: CategoryBreakdown;
}

export interface SheetRow {
  timestamp: string;
  name: string;
  electricityKwh: number;
  carTravelKm: number;
  bikeTravelKm: number;
  flightDistanceKm: number;
  lpgUsageKg: number;
  totalEmissionKg: number;
}

export interface ComparisonResult {
  isFirstSubmission: boolean;
  current: EmissionResult;
  previous: EmissionResult | null;
  previousTimestamp: string | null;
  deltaKg: number | null;
  deltaPercent: number | null;
  trend: "up" | "down" | "same" | null;
}

export interface SubmitResponse {
  name: string;
  timestamp: string;
  comparison: ComparisonResult;
  suggestions: string[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequestBody {
  name: string;
  messages: ChatMessage[];
}
