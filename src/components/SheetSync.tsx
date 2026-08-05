"use client";

import { useState, useEffect } from "react";
import { SubmitResponse } from "@/lib/types";

interface Props {
  onSelectResult: (result: SubmitResponse) => void;
}

export default function SheetSync({ onSelectResult }: Props) {
  const [names, setNames] = useState<string[]>([]);
  const [selectedName, setSelectedName] = useState<string>("");
  
  const [isLoadingNames, setIsLoadingNames] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchNames() {
    setIsLoadingNames(true);
    setError(null);
    try {
      const res = await fetch("/api/sheet/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load names.");
      
      setNames(data.names || []);
      if (data.names?.length > 0 && !selectedName) {
        setSelectedName(data.names[0]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch names from sheet.");
    } finally {
      setIsLoadingNames(false);
    }
  }

  useEffect(() => {
    fetchNames();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSync() {
    if (!selectedName) return;
    
    setIsSyncing(true);
    setError(null);

    try {
      const res = await fetch(`/api/sheet/sync/${encodeURIComponent(selectedName)}`);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Failed to sync user data.");
      }
      
      onSelectResult(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong during sync.");
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <div className="sheet-sync">
      <div className="header-row">
        <h2>Sync from Google Sheet</h2>
        <button 
          type="button" 
          className="refresh-btn" 
          onClick={fetchNames} 
          disabled={isLoadingNames || isSyncing}
          title="Refresh names list"
        >
          {isLoadingNames ? "..." : "↻"}
        </button>
      </div>
      <p className="hint">
        Pull the latest row for someone directly from the live spreadsheet.
      </p>

      <div className="controls">
        <label className="field select-wrap">
          <select 
            value={selectedName} 
            onChange={(e) => setSelectedName(e.target.value)}
            disabled={names.length === 0 || isSyncing}
          >
            {names.length === 0 ? (
              <option value="">No names found yet</option>
            ) : (
              names.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))
            )}
          </select>
        </label>

        <button 
          type="button" 
          className="sync-btn"
          onClick={handleSync}
          disabled={!selectedName || isSyncing}
        >
          {isSyncing ? "Syncing..." : "Load Latest"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <style jsx>{`
        .sheet-sync {
          display: flex;
          flex-direction: column;
        }

        .header-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 0 0 4px;
        }

        h2 {
          font-family: var(--font-display);
          font-size: 20px;
          margin: 0;
        }

        .refresh-btn {
          background: var(--surface-raised);
          border: 1px solid var(--border);
          color: var(--text-primary);
          border-radius: 6px;
          width: 26px;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 14px;
          transition: background 0.1s ease;
        }

        .refresh-btn:hover:not(:disabled) {
          background: var(--border);
        }

        .refresh-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .hint {
          color: var(--text-muted);
          font-size: 13px;
          margin: 0 0 20px;
        }

        .controls {
          display: flex;
          gap: 12px;
          align-items: stretch;
        }

        .field {
          flex: 1;
          display: flex;
          flex-direction: column;
          color: var(--text-muted);
        }

        select {
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 14px;
          cursor: pointer;
          height: 100%;
          outline: none;
          appearance: none;
          /* Custom dropdown arrow */
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23a1a1aa' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 12px center;
          background-size: 16px;
        }

        select:focus {
          border-color: var(--accent-teal);
        }

        select:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .sync-btn {
          background: var(--surface-raised);
          border: 1px solid var(--border-strong);
          color: var(--accent-teal);
          border-radius: 8px;
          padding: 0 20px;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }

        .sync-btn:hover:not(:disabled) {
          background: rgba(124, 152, 133, 0.15);
        }

        .sync-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .error {
          color: var(--accent-ochre);
          font-size: 13px;
          margin: 12px 0 0;
        }
      `}</style>
    </div>
  );
}
