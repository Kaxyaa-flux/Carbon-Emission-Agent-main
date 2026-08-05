"use client";

import { SubmitResponse } from "@/lib/types";

interface Props {
  result: SubmitResponse | null;
}

function EmissionGauge({ value }: { value: number }) {
  // Semicircle gauge, 0 -> maxScale mapped across 180 degrees.
  const maxScale = Math.max(25, Math.ceil((value * 1.4) / 25) * 25);
  const pct = Math.min(value / maxScale, 1);
  const angle = -180 + pct * 180; // -180 (left) to 0 (right)
  const rad = (angle * Math.PI) / 180;
  const cx = 110;
  const cy = 110;
  const r = 84;
  const needleX = cx + r * Math.cos(rad);
  const needleY = cy + r * Math.sin(rad);

  const ticks = Array.from({ length: 6 }, (_, i) => {
    const tAngle = -180 + (i / 5) * 180;
    const tRad = (tAngle * Math.PI) / 180;
    const x1 = cx + 92 * Math.cos(tRad);
    const y1 = cy + 92 * Math.sin(tRad);
    const x2 = cx + 100 * Math.cos(tRad);
    const y2 = cy + 100 * Math.sin(tRad);
    return { x1, y1, x2, y2, value: Math.round((i / 5) * maxScale) };
  });

  return (
    <svg viewBox="0 0 220 130" className="gauge">
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke="var(--border)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${
          cx + r * Math.cos(rad)
        } ${cy + r * Math.sin(rad)}`}
        fill="none"
        stroke="var(--accent-sage)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {ticks.map((t, i) => (
        <line
          key={i}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke="var(--text-faint)"
          strokeWidth="1.5"
        />
      ))}
      <line
        x1={cx}
        y1={cy}
        x2={needleX}
        y2={needleY}
        stroke="var(--accent-ochre)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="4" fill="var(--accent-ochre)" />
      <text
        x={cx}
        y={cy - 22}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="22"
        fill="var(--text-primary)"
      >
        {value.toFixed(1)}
      </text>
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10"
        fill="var(--text-muted)"
      >
        kg CO2e
      </text>
    </svg>
  );
}

export default function ResultsCard({ result }: Props) {
  if (!result) {
    return (
      <div className="empty">
        <p>Submit your activity to see the reading.</p>
        <style jsx>{`
          .empty {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            min-height: 240px;
            color: var(--text-faint);
            font-size: 14px;
            text-align: center;
          }
        `}</style>
      </div>
    );
  }

  const { comparison, suggestions, name } = result;
  const { current, isFirstSubmission, deltaKg, deltaPercent, trend } = comparison;

  return (
    <div className="results">
      <div className="header-row">
        <h2>{name}'s Reading</h2>
        {isFirstSubmission ? (
          <span className="badge badge-new">First Submission</span>
        ) : (
          <span className={`badge ${trend === "up" ? "badge-up" : trend === "down" ? "badge-down" : "badge-same"}`}>
            {trend === "up" ? "▲" : trend === "down" ? "▼" : "—"} {Math.abs(deltaPercent ?? 0)}% vs last time
          </span>
        )}
      </div>

      <div className="gauge-wrap">
        <EmissionGauge value={current.totalEmissionKg} />
      </div>

      {!isFirstSubmission && deltaKg !== null && (
        <p className="delta-line">
          {deltaKg > 0 ? "Up" : deltaKg < 0 ? "Down" : "Unchanged"} by{" "}
          <span className="mono">{Math.abs(deltaKg).toFixed(2)} kg</span> compared to the
          previous submission.
        </p>
      )}

      <div className="breakdown">
        {current.breakdown.map((b) => (
          <div className="bar-row" key={b.category}>
            <span className="bar-label">{b.label}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width: `${b.percentOfTotal}%`,
                  background:
                    b.category === current.dominantCategory.category
                      ? "var(--accent-ochre)"
                      : "var(--accent-sage)",
                }}
              />
            </div>
            <span className="bar-value mono">{b.emissionKg.toFixed(2)} kg</span>
          </div>
        ))}
      </div>

      <div className="suggestions">
        <h3>Suggestions</h3>
        <ul>
          {suggestions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>

      <style jsx>{`
        .header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 8px;
        }

        h2 {
          font-family: var(--font-display);
          font-size: 20px;
          margin: 0;
        }

        .badge {
          font-family: var(--font-mono);
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .badge-new {
          background: var(--surface-raised);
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
          background: var(--surface-raised);
          color: var(--text-muted);
        }

        .gauge-wrap {
          display: flex;
          justify-content: center;
          margin: 12px 0 4px;
        }

        .gauge {
          width: 220px;
          height: 130px;
        }

        .delta-line {
          text-align: center;
          color: var(--text-muted);
          font-size: 13px;
          margin: 0 0 20px;
        }

        .mono {
          font-family: var(--font-mono);
          color: var(--text-primary);
        }

        .breakdown {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 24px;
        }

        .bar-row {
          display: grid;
          grid-template-columns: 92px 1fr 64px;
          align-items: center;
          gap: 10px;
        }

        .bar-label {
          font-size: 12px;
          color: var(--text-muted);
        }

        .bar-track {
          background: var(--surface-raised);
          border-radius: 6px;
          height: 8px;
          overflow: hidden;
        }

        .bar-fill {
          height: 100%;
          border-radius: 6px;
          transition: width 0.4s ease;
        }

        .bar-value {
          font-size: 12px;
          text-align: right;
        }

        .suggestions h3 {
          font-family: var(--font-display);
          font-size: 14px;
          color: var(--text-muted);
          margin: 0 0 10px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        .suggestions ul {
          margin: 0;
          padding-left: 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .suggestions li {
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}
