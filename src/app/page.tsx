"use client";

import { useState } from "react";
import SubmissionForm from "@/components/SubmissionForm";
import ResultsCard from "@/components/ResultsCard";
import CSVUpload from "@/components/CSVUpload";
import SheetSync from "@/components/SheetSync";
import SummaryGenerator from "@/components/SummaryGenerator";
import Chatbot from "@/components/Chatbot";
import { SubmitResponse } from "@/lib/types";

export default function Home() {
  const [result, setResult] = useState<SubmitResponse | null>(null);

  return (
    <main className="page">
      <header className="page-header">
        <span className="eyebrow">CO2E READOUT · v1</span>
        <h1>Carbon Emissions Assistant</h1>
        <p className="subtitle">
          Log a submission, get an instant kg CO2e reading, and see exactly how it moved
          since last time — then ask the assistant why.
        </p>
      </header>

      <div className="grid">
        <section className="panel">
          <SubmissionForm onResult={setResult} />
        </section>

        <section className="panel">
          <ResultsCard result={result} />
        </section>
      </div>

      <section className="panel upload-panel">
        <CSVUpload onSelectResult={setResult} activeResult={result} />
      </section>

      <section className="panel sync-panel">
        <SheetSync onSelectResult={setResult} />
      </section>

      {result && (
        <section className="panel chat-panel">
          <Chatbot name={result.name} />
        </section>
      )}

      <section className="panel summary-panel">
        <SummaryGenerator />
      </section>

      <style jsx>{`
        .page {
          max-width: 1080px;
          margin: 0 auto;
          padding: 64px 24px 96px;
        }

        .page-header {
          margin-bottom: 40px;
          max-width: 640px;
        }

        .eyebrow {
          font-family: var(--font-mono);
          font-size: 12px;
          letter-spacing: 0.12em;
          color: var(--accent-sage);
        }

        h1 {
          font-family: var(--font-display);
          font-size: 40px;
          font-weight: 600;
          letter-spacing: -0.01em;
          margin: 12px 0 12px;
        }

        .subtitle {
          color: var(--text-muted);
          font-size: 15px;
          line-height: 1.6;
          margin: 0;
        }

        .grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
          gap: 20px;
          align-items: start;
        }

        .panel {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 28px;
        }

        .chat-panel {
          margin-top: 20px;
        }

        .upload-panel {
          margin-top: 20px;
        }

        .sync-panel {
          margin-top: 20px;
        }

        .summary-panel {
          margin-top: 20px;
        }

        @media (max-width: 860px) {
          .grid {
            grid-template-columns: 1fr;
          }
          h1 {
            font-size: 30px;
          }
        }
      `}</style>
    </main>
  );
}
