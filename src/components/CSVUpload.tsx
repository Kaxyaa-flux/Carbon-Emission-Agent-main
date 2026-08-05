"use client";

import { useState, useRef } from "react";
import { SubmitResponse } from "@/lib/types";

interface Props {
  onSelectResult?: (result: SubmitResponse) => void;
  activeResult?: SubmitResponse | null;
}

export default function CSVUpload({ onSelectResult, activeResult }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<SubmitResponse[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setError(null);
    setLoading(true);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      setResults(data.results);
      if (data.results.length > 0 && onSelectResult) {
        onSelectResult(data.results[0]);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong during upload.");
    } finally {
      setLoading(false);
    }
  }

  function downloadSampleCsv() {
    const headers = "name,electricityKwh,carTravelKm,bikeTravelKm,flightDistanceKm,lpgUsageKg\n";
    const row1 = "Alice,150,50,10,0,14.2\n";
    const row2 = "Bob,200,120,0,800,0\n";
    const csvContent = headers + row1 + row2;
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sample_submissions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="csv-upload">
      <h2>Bulk Upload CSV</h2>
      <p className="hint">Upload a CSV to process multiple submissions at once.</p>

      <form onSubmit={handleSubmit} className="form">
        <label className="field">
          <span>Select CSV File</span>
          <input
            type="file"
            accept=".csv"
            ref={fileInputRef}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            disabled={loading}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={!file || loading}>
          {loading ? "Processing Batch…" : "Upload & Calculate"}
        </button>
      </form>
      
      <div className="sample-link-wrap">
        <button className="text-button" onClick={downloadSampleCsv} type="button">
          Download a sample CSV
        </button>
      </div>

      {results && (
        <div className="results-table-wrap">
          <h3>Batch Results ({results.length} processed)</h3>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="right">Total kg CO2e</th>
                  <th>Trend</th>
                  <th>Dominant Category</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => {
                  const isActive = activeResult?.name === r.name && activeResult?.timestamp === r.timestamp;
                  return (
                    <tr
                      key={i}
                      className={isActive ? "active-row" : "clickable-row"}
                      onClick={() => onSelectResult?.(r)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectResult?.(r);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                    >
                      <td>{r.name}</td>
                      <td className="right mono">{r.comparison.current.totalEmissionKg.toFixed(1)}</td>
                      <td>
                        {r.comparison.isFirstSubmission ? (
                          <span className="badge badge-new">First Submission</span>
                        ) : (
                          <span className={`badge ${r.comparison.trend === "up" ? "badge-up" : r.comparison.trend === "down" ? "badge-down" : "badge-same"}`}>
                            {r.comparison.trend === "up" ? "▲" : r.comparison.trend === "down" ? "▼" : "—"} {Math.abs(r.comparison.deltaPercent ?? 0)}%
                          </span>
                        )}
                      </td>
                      <td>{r.comparison.current.dominantCategory.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style jsx>{`
        .csv-upload {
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

        .form {
          display: flex;
          flex-direction: column;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 14px;
          font-size: 13px;
          color: var(--text-muted);
        }

        input[type="file"] {
          background: var(--surface-raised);
          border: 1px dashed var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 13px;
          cursor: pointer;
        }

        input[type="file"]:focus {
          border-color: var(--accent-teal);
        }
        
        input[type="file"]::file-selector-button {
          background: var(--surface);
          border: 1px solid var(--border-strong);
          color: var(--text-primary);
          padding: 4px 10px;
          border-radius: 4px;
          margin-right: 12px;
          cursor: pointer;
          font-family: var(--font-display);
        }

        button[type="submit"] {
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

        button[type="submit"]:hover:not(:disabled) {
          filter: brightness(1.08);
        }

        button[type="submit"]:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .sample-link-wrap {
          margin-top: 16px;
          text-align: center;
        }
        
        .text-button {
          background: none;
          border: none;
          color: var(--accent-teal);
          font-size: 13px;
          text-decoration: underline;
          cursor: pointer;
          padding: 4px;
          font-family: inherit;
        }
        
        .text-button:hover {
          color: var(--text-primary);
        }

        .error {
          color: var(--accent-ochre);
          font-size: 13px;
          margin: 4px 0 0;
        }

        .results-table-wrap {
          margin-top: 32px;
          border-top: 1px solid var(--border);
          padding-top: 24px;
        }

        h3 {
          font-family: var(--font-display);
          font-size: 16px;
          margin: 0 0 16px;
        }

        .table-scroll {
          overflow-x: auto;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          text-align: left;
        }

        th, td {
          padding: 10px 14px;
          border-bottom: 1px solid var(--border);
          white-space: nowrap;
        }

        th {
          color: var(--text-muted);
          font-weight: normal;
        }

        tr:last-child td {
          border-bottom: none;
        }
        
        .clickable-row {
          cursor: pointer;
          transition: background 0.15s ease;
        }

        .clickable-row:hover,
        .clickable-row:focus-visible {
          background: var(--surface-raised);
          outline: none;
        }

        .active-row {
          background: var(--surface-raised);
          position: relative;
        }

        .active-row::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: var(--accent-teal);
        }
        
        .right {
          text-align: right;
        }

        .mono {
          font-family: var(--font-mono);
        }

        .badge {
          font-family: var(--font-mono);
          font-size: 11px;
          padding: 4px 8px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .badge-new {
          background: var(--surface);
          color: var(--accent-teal);
          border: 1px solid var(--border-strong);
        }

        .badge-up {
          background: rgba(184, 134, 43, 0.12);
          color: var(--accent-ochre);
        }

        .badge-down {
          background: rgba(124, 152, 133, 0.12);
          color: var(--accent-sage);
        }

        .badge-same {
          background: var(--surface);
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}
