"use client";

import React, { useMemo, useState } from "react";
import type { SplitRow } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface SplitMethodProps {
  splits: SplitRow[];
}

export function SplitMethod({ splits }: SplitMethodProps) {
  const [resampled, setResampled] = useState(false);
  const [viewTable, setViewTable] = useState(false);

  const summary = useMemo(() => {
    const totalRaw = splits.reduce((acc, s) => acc + s.raw_rows, 0);
    const train = splits.find((s) => s.split === "train");
    const val = splits.find((s) => s.split === "val");
    const trainPlusVal = (train?.final_1h_ahead_rows ?? 0) + (val?.final_1h_ahead_rows ?? 0);
    return { totalRaw, trainPlusVal };
  }, [splits]);

  return (
    <section
      data-section="split-method"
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
            CHRONOLOGICAL SPLIT &amp; RESAMPLING
            <TechPopover label="spec" title="Locked Split & Training Size">
              <div>Final locked models trained on train+val = {summary.trainPlusVal.toLocaleString("en-US")} hourly rows</div>
              <div>Resample rule: 1h mean/sum with min_count=30</div>
              <div>Features: 23 gap-safe predictors</div>
            </TechPopover>
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            Strict Past-to-Future Split (70% / 15% / 15%)
          </h2>
          <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
            We slice the timeline in chronological order before cleaning or scaling so 2010 test data never leaks into 2006–2009 training.
          </p>
        </div>

        <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setResampled((v) => !v)}
            className="mono-tabular"
            style={{
              padding: "0.45rem 0.75rem",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: resampled ? "var(--accent)" : "var(--bg-elevated)",
              color: resampled ? "#fff" : "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
              fontWeight: 600,
            }}
          >
            {resampled ? "Resample: 1h Engineered" : "Resample: Raw 1-min"}
          </button>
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
            {viewTable ? "Hide table" : "View as table"}
          </button>
        </div>
      </div>

      {/* 3-step Split -> Resample -> Features diagram */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "var(--space-3)",
          marginBottom: "var(--space-6)",
        }}
      >
        {[
          { step: "1. Split First", detail: "70 / 15 / 15 chronological slice before any preprocessing" },
          { step: "2. Resample", detail: "Drop '?' within each split → 1h bins (min_count=30)" },
          { step: "3. Features", detail: "Contiguous clock grid → 23 gap-safe lag & calendar cols" },
        ].map((item) => (
          <div
            key={item.step}
            style={{
              padding: "var(--space-3) var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", fontWeight: 600 }}>
              {item.step}
            </div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginTop: "0.2rem" }}>
              {item.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Proportional Split Timeline */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <div style={{ display: "flex", gap: "4px", width: "100%" }}>
          {splits.map((sp) => {
            const pct = (sp.raw_rows / summary.totalRaw) * 100;
            const bg =
              sp.split === "train"
                ? "var(--accent-cool)"
                : sp.split === "val"
                ? "var(--accent-warn)"
                : "var(--accent)";
            return (
              <div
                key={sp.split}
                style={{
                  flex: `${pct} 1 0%`,
                  padding: "var(--space-3)",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: bg,
                  color: "#fff",
                  minWidth: "90px",
                }}
              >
                <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", textTransform: "uppercase" }}>
                  {sp.split} ({pct.toFixed(0)}%)
                </div>
                <div className="mono-tabular" style={{ fontSize: "var(--text-lg)", fontWeight: 700, margin: "0.2rem 0" }}>
                  {resampled ? sp.final_1h_ahead_rows.toLocaleString() : sp.raw_rows.toLocaleString()}
                </div>
                <div className="mono-tabular" style={{ fontSize: "0.7rem", opacity: 0.9 }}>
                  {resampled
                    ? `${sp.final_target_start.slice(0, 10)} → ${sp.final_target_end.slice(0, 10)}`
                    : `${sp.raw_start.slice(0, 10)} → ${sp.raw_end.slice(0, 10)}`}
                </div>
              </div>
            );
          })}
        </div>

        {/* Calibration chip */}
        <div
          style={{
            marginTop: "var(--space-3)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <span
            className="mono-tabular"
            style={{
              fontSize: "var(--text-xs)",
              padding: "0.25rem 0.6rem",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-sunken)",
              border: "1px solid var(--border)",
            }}
          >
            Final model trained on train+val = {summary.trainPlusVal.toLocaleString()} rows
          </span>
          <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Toggle &quot;Resample&quot; to compare raw 1-min counts vs. final 1h-ahead rows
          </span>
        </div>
      </div>

      {viewTable && (
        <div
          style={{
            marginTop: "var(--space-4)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            overflowX: "auto",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.45rem" }}>Split</th>
                <th style={{ padding: "0.45rem" }}>Raw Rows</th>
                <th style={{ padding: "0.45rem" }}>Dropped &apos;?&apos;</th>
                <th style={{ padding: "0.45rem" }}>Valid 1h</th>
                <th style={{ padding: "0.45rem" }}>Final 1h-Ahead</th>
                <th style={{ padding: "0.45rem" }}>Target Range</th>
              </tr>
            </thead>
            <tbody>
              {splits.map((sp) => (
                <tr key={sp.split} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td className="mono-tabular" style={{ padding: "0.45rem", textTransform: "uppercase" }}>{sp.split}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{sp.raw_rows.toLocaleString()}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{sp.dropped_missing_mins.toLocaleString()}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{sp.valid_hourly_rows.toLocaleString()}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{sp.final_1h_ahead_rows.toLocaleString()}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>
                    {sp.final_target_start.slice(0, 10)} → {sp.final_target_end.slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
