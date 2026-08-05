"use client";

import { useState } from "react";

export default function SummaryGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(dataset: "main" | "secondary") {
    setIsGenerating(true);
    setResultMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/summary/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataset }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate summaries.");
      }

      setResultMessage(
        `Generated ${data.processedCount} summaries, ${data.skippedCount} already had one, ${data.totalRows} rows total.`
      );
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="summary-generator">
      <h2>Batch AI Summaries</h2>
      <p className="hint">
        Generate AI summaries for any missing rows in your datasets. 
        This is additive and will not overwrite existing summaries.
      </p>

      <div className="button-group">
        <button 
          type="button" 
          className="generate-btn secondary"
          onClick={() => handleGenerate("secondary")}
          disabled={isGenerating}
        >
          {isGenerating ? "Processing Rows..." : "Generate for Secondary Dataset"}
        </button>

        <button 
          type="button" 
          className="generate-btn main"
          onClick={() => handleGenerate("main")}
          disabled={isGenerating}
        >
          {isGenerating ? "Processing Rows..." : "Generate for Main Submissions"}
        </button>
      </div>

      {resultMessage && <p className="success-msg">{resultMessage}</p>}
      {error && <p className="error-msg">{error}</p>}

      <style jsx>{`
        .summary-generator {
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
          font-size: 14px;
          margin: 0 0 20px;
          line-height: 1.5;
        }

        .button-group {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .generate-btn {
          color: white;
          border: none;
          border-radius: 8px;
          padding: 12px 24px;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 15px;
          cursor: pointer;
          transition: opacity 0.2s ease, transform 0.1s ease;
        }

        .generate-btn.secondary {
          background: var(--accent-sage);
        }

        .generate-btn.main {
          background: var(--accent-teal);
        }

        .generate-btn:hover:not(:disabled) {
          opacity: 0.9;
          transform: translateY(-1px);
        }

        .generate-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .success-msg {
          color: var(--accent-sage);
          font-size: 14px;
          margin: 16px 0 0;
          font-weight: 500;
        }

        .error-msg {
          color: var(--accent-ochre);
          font-size: 14px;
          margin: 16px 0 0;
        }
      `}</style>
    </div>
  );
}
