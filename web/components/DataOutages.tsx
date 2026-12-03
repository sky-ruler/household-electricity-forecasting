"use client";

import React, { useState } from "react";
import type { MetaData, OutagesData, SplitRow } from "@/lib/data/schemas";
import { OutageStrip } from "./OutageStrip";
import { LagProbe } from "./LagProbe";
import { TechPopover } from "./TechPopover";

interface DataOutagesProps {
  meta: MetaData;
  outages: OutagesData;
  splits: SplitRow[];
  hideProbe?: boolean;
}

export function DataOutages({ meta, outages, splits, hideProbe = false }: DataOutagesProps) {
  const [viewTable, setViewTable] = useState(false);

  const stats = [
    { label: "Raw Minute Readings", value: meta.raw_rows.toLocaleString("en-US") },
    { label: "Measurements per Minute", value: String(meta.raw_columns) },
    { label: "Timeline", value: `${meta.raw_start.slice(0, 10)} → ${meta.raw_end.slice(0, 10)}` },
    { label: "Power Outage Gaps", value: `${meta.outage_blocks} blocks (~${meta.missing_pct.toFixed(1)}%)` },
  ];

  return (
    <section
      data-section="data-outages"
      style={{
        padding: "var(--space-8) 0",
        borderTop: "1px solid var(--border)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "var(--space-4)",
          marginBottom: "var(--space-6)",
        }}
      >
        <div>
          <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
            DATA AUDIT &amp; OUTAGES
            <TechPopover label="spec" title="UCI Dataset ID 235">
              <div>Target: {meta.target}</div>
              <div>Exact missing rate: {meta.missing_pct.toFixed(4)}% ({meta.missing_rows.toLocaleString("en-US")} mins)</div>
              <div>Resampling: 1h blocks with min_count=30 valid mins</div>
            </TechPopover>
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            4 Years of Meter Data &amp; 71 Power Outages
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setViewTable((v) => !v)}
          className="mono-tabular"
          style={{
            padding: "0.45rem 0.7rem",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--bg-elevated)",
            color: "var(--ink)",
            cursor: "pointer",
            fontSize: "var(--text-xs)",
          }}
        >
          {viewTable ? "Hide outage table" : "View as table"}
        </button>
      </div>

      {/* Four big tabular stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "var(--space-4)",
          marginBottom: "var(--space-6)",
        }}
      >
        {stats.map((st) => (
          <div
            key={st.label}
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>{st.label}</div>
            <div className="mono-tabular" style={{ fontSize: "var(--text-lg)", fontWeight: 600, marginTop: "0.2rem" }}>
              {st.value}
            </div>
          </div>
        ))}
      </div>

      {!hideProbe && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <OutageStrip outages={outages} splits={splits} rawStart={meta.raw_start} rawEnd={meta.raw_end} />
          <LagProbe outages={outages} />
        </div>
      )}

      <p style={{ marginTop: "var(--space-3)", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
        <strong>Margin Note (min_count=30):</strong> During hourly resampling, any hour with fewer than 30 valid
        1-minute readings is marked incomplete (<code style={{ fontSize: "0.9em" }}>NaN</code>) so partial outages never
        skew hourly averages or sub-metering totals. Use <code style={{ fontSize: "0.9em" }}>ArrowLeft</code>/
        <code style={{ fontSize: "0.9em" }}>ArrowRight</code> (<code style={{ fontSize: "0.9em" }}>Shift</code> for 24h)
        or <code style={{ fontSize: "0.9em" }}>N</code> to probe blind spots.
      </p>

      {viewTable && (
        <div
          style={{
            marginTop: "var(--space-4)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            overflowX: "auto",
            maxHeight: "320px",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.4rem" }}>Rank</th>
                <th style={{ padding: "0.4rem" }}>Start</th>
                <th style={{ padding: "0.4rem" }}>End</th>
                <th style={{ padding: "0.4rem" }}>Minutes</th>
                <th style={{ padding: "0.4rem" }}>Hours</th>
              </tr>
            </thead>
            <tbody>
              {outages.blocks.slice(0, 20).map((b) => (
                <tr key={b.rank} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td className="mono-tabular" style={{ padding: "0.4rem" }}>#{b.rank}</td>
                  <td className="mono-tabular" style={{ padding: "0.4rem" }}>{b.start}</td>
                  <td className="mono-tabular" style={{ padding: "0.4rem" }}>{b.end}</td>
                  <td className="mono-tabular" style={{ padding: "0.4rem" }}>{b.minutes.toLocaleString()}</td>
                  <td className="mono-tabular" style={{ padding: "0.4rem" }}>{b.hours.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
