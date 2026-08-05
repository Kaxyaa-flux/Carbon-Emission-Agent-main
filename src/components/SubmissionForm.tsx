"use client";

import { useState } from "react";
import { SubmitResponse } from "@/lib/types";

interface Props {
  onResult: (result: SubmitResponse) => void;
}

const FIELDS: {
  key: "electricityKwh" | "carTravelKm" | "bikeTravelKm" | "flightDistanceKm" | "lpgUsageKg";
  label: string;
  unit: string;
}[] = [
  { key: "electricityKwh", label: "Electricity", unit: "kWh" },
  { key: "carTravelKm", label: "Car Travel", unit: "km" },
  { key: "bikeTravelKm", label: "Bike Travel", unit: "km" },
  { key: "flightDistanceKm", label: "Flight Distance", unit: "km" },
  { key: "lpgUsageKg", label: "LPG Usage", unit: "kg" },
];

export default function SubmissionForm({ onResult }: Props) {
  const [name, setName] = useState("");
  const [values, setValues] = useState<Record<string, string>>({
    electricityKwh: "",
    carTravelKm: "",
    bikeTravelKm: "",
    flightDistanceKm: "",
    lpgUsageKg: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          electricityKwh: values.electricityKwh || 0,
          carTravelKm: values.carTravelKm || 0,
          bikeTravelKm: values.bikeTravelKm || 0,
          flightDistanceKm: values.flightDistanceKm || 0,
          lpgUsageKg: values.lpgUsageKg || 0,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Submission failed.");
      }

      onResult(data as SubmitResponse);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <h2>New Submission</h2>
      <p className="hint">Enter today's activity. Leave a field at 0 if it doesn't apply.</p>

      <label className="field">
        <span>Name</span>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Akhil"
        />
      </label>

      {FIELDS.map((f) => (
        <label className="field" key={f.key}>
          <span>
            {f.label} <em>({f.unit})</em>
          </span>
          <input
            type="number"
            min={0}
            step="0.1"
            inputMode="decimal"
            value={values[f.key]}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
            placeholder="0"
          />
        </label>
      ))}

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={loading}>
        {loading ? "Calculating…" : "Submit & Calculate"}
      </button>

      <style jsx>{`
        .form {
          display: flex;
          flex-direction: column;
        }

        h2 {
          font-family: var(--font-display);
          font-size: 20px;
          margin: 0 0 4px;
        }

        .hint {
          color: var(--text-muted);
          font-size: 13px;
          margin: 0 0 20px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 14px;
          font-size: 13px;
          color: var(--text-muted);
        }

        .field em {
          font-style: normal;
          color: var(--text-faint);
          font-family: var(--font-mono);
        }

        input {
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 14px;
        }

        input:focus {
          border-color: var(--accent-teal);
        }

        button {
          margin-top: 8px;
          background: var(--accent-sage);
          color: #0e1412;
          border: none;
          border-radius: 8px;
          padding: 12px 16px;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: filter 0.15s ease;
        }

        button:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .error {
          color: var(--accent-ochre);
          font-size: 13px;
          margin: 4px 0 0;
        }
      `}</style>
    </form>
  );
}
