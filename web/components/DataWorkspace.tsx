"use client";

import React, { useState } from "react";
import type { MetaData, OutagesData, SplitRow } from "@/lib/data/schemas";
import { DataOutages } from "./DataOutages";
import { OutageStrip } from "./OutageStrip";
import { SplitMethod } from "./SplitMethod";
import { LagProbe } from "./LagProbe";

interface DataWorkspaceProps {
  meta: MetaData;
  outages: OutagesData;
  splits: SplitRow[];
}

type DataTab = "timeline_split" | "lookback_tester";

export function DataWorkspace({ meta, outages, splits }: DataWorkspaceProps) {
  const [tab, setTab] = useState<DataTab>("timeline_split");

  return (
    <div>
      {/* Top Visual Guide Banner */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          marginBottom: "var(--space-4)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "var(--space-4)",
        }}
      >
        <div>
          <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
            DATA &amp; SPLIT WORKSPACE
          </p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.2rem 0" }}>
            Clean Chronological Data Without Gap Leakage
          </h1>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Switch between the 4-year chronological split overview and the interactive 1h / 24h / 7d lookback gap tester.
          </p>
        </div>

        {/* 2 Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Data Workspace Tabs"
          style={{
            display: "inline-flex",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            overflow: "hidden",
            backgroundColor: "var(--bg)",
          }}
        >
          {(
            [
              { id: "timeline_split", label: "1 · 4-Year Timeline & 70/15/15 Split" },
              { id: "lookback_tester", label: "2 · Lookback Gap Tester (1h / 24h / 7d)" },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className="mono-tabular"
                style={{
                  padding: "0.5rem 0.85rem",
                  border: "none",
                  borderRight: "1px solid var(--border)",
                  backgroundColor: active ? "var(--accent)" : "transparent",
                  color: active ? "#fff" : "var(--ink)",
                  cursor: "pointer",
                  fontSize: "var(--text-xs)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: 4-Year Timeline & 70/15/15 Split */}
      {tab === "timeline_split" && (
        <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <DataOutages meta={meta} outages={outages} splits={splits} hideProbe />
          <OutageStrip outages={outages} splits={splits} rawStart={meta.raw_start} rawEnd={meta.raw_end} />
          <SplitMethod splits={splits} />
        </div>
      )}

      {/* Tab 2: Lookback Gap Tester (1h / 24h / 7d) */}
      {tab === "lookback_tester" && (
        <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <svg viewBox="0 0 640 62" style={{ width: "100%", maxWidth: "620px", height: "auto", display: "block" }}>
              <rect x="10" y="12" width="130" height="36" rx="4" fill="var(--bg-sunken)" stroke="var(--border)" />
              <text x="75" y="34" textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono-tabular">-168h (7d ago)</text>
              <line x1="140" y1="30" x2="180" y2="30" stroke="var(--accent-cool)" strokeWidth="2" />
              <rect x="180" y="12" width="130" height="36" rx="4" fill="var(--bg-sunken)" stroke="var(--border)" />
              <text x="245" y="34" textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono-tabular">-24h (Yesterday)</text>
              <line x1="310" y1="30" x2="350" y2="30" stroke="var(--accent-cool)" strokeWidth="2" />
              <rect x="350" y="12" width="110" height="36" rx="4" fill="var(--bg-sunken)" stroke="var(--border)" />
              <text x="405" y="34" textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono-tabular">-1h (Hour t)</text>
              <line x1="460" y1="30" x2="500" y2="30" stroke="var(--accent)" strokeWidth="2" />
              <rect x="500" y="12" width="130" height="36" rx="4" fill="var(--accent)" />
              <text x="565" y="34" textAnchor="middle" fontSize="11" fill="#fff" className="mono-tabular">Target (t+1h)</text>
            </svg>
            <p style={{ margin: "0.4rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              Every forecast row checks all three lookbacks on a continuous clock grid—if any lands inside an outage, that row is cleanly dropped.
            </p>
          </div>
          <LagProbe outages={outages} />
        </div>
      )}
    </div>
  );
}
