"use client";

import React, { useState } from "react";
import type { LeakageData, MetaData } from "@/lib/data/schemas";

interface CopyVivaSummaryProps {
  meta: MetaData;
  leakage: LeakageData;
}

export function CopyVivaSummary({ meta, leakage }: CopyVivaSummaryProps) {
  const [copied, setCopied] = useState(false);

  const leakyRow = leakage.experiments.find((e) => e.experiment.includes("LEAKY - Linear")) ?? leakage.experiments[0];

  const handleCopy = async () => {
    const summaryText = [
      `Project 9: Household Electricity Consumption Prediction (Group ${meta.group})`,
      `Dataset: ${meta.dataset} (${meta.raw_rows.toLocaleString("en-US")} minute rows, ${meta.outage_blocks} outage blocks / ${meta.missing_pct}% missing)`,
      `Method: Strict 70/15/15 chronological split before cleaning; 1h resampling (min_count=30); ${meta.num_features} gap-safe lag, rolling, appliance & cyclical features.`,
      `Winner Model: ${meta.winner_model}`,
      `Held-Out Test Results: R² = ${meta.winner_test_r2.toFixed(2)} (${meta.winner_test_r2.toFixed(6)}), Adjusted R² = ${meta.winner_test_adj_r2.toFixed(6)}, RMSE = ${meta.winner_test_rmse.toFixed(2)} kW (${meta.winner_test_rmse.toFixed(6)} kW), MAE = ${meta.winner_test_mae.toFixed(2)} kW (${meta.winner_test_mae.toFixed(6)} kW).`,
      `Leakage Takeaway: Including same-hour Global_intensity (r = ${leakage.raw_pearson_global_intensity.toFixed(6)}) fakes R² = ${leakyRow?.R2.toFixed(6)} via P ≈ V × I / 1000; excluding it yields honest 1-hour-ahead forecasting.`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="no-print" style={{ display: "inline-flex", gap: "0.5rem", flexWrap: "wrap" }}>
      <button
        type="button"
        onClick={handleCopy}
        className="mono-tabular"
        style={{
          padding: "0.45rem 0.85rem",
          borderRadius: "var(--radius-sm)",
          border: "1px solid var(--border)",
          backgroundColor: copied ? "var(--accent-ok)" : "var(--accent)",
          color: "#fff",
          cursor: "pointer",
          fontSize: "var(--text-xs)",
          fontWeight: 600,
        }}
      >
        {copied ? "Copied Viva Summary!" : "Copy Viva Summary"}
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="mono-tabular"
        style={{
          padding: "0.45rem 0.85rem",
          borderRadius: "var(--radius-sm)",
          border: "1px solid var(--border)",
          backgroundColor: "var(--bg-elevated)",
          color: "var(--ink)",
          cursor: "pointer",
          fontSize: "var(--text-xs)",
          fontWeight: 600,
        }}
      >
        Print / Save PDF
      </button>
    </div>
  );
}
