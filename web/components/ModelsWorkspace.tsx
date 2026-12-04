"use client";

import React, { useState } from "react";
import type { OverfitTraces, SameHourSummary, TestMetric, ValRun } from "@/lib/data/schemas";
import { Leaderboard } from "./Leaderboard";
import { Benchmark } from "./Benchmark";

export interface NaiveBaselineStats {
  count: number;
  mae: number;
  rmse: number;
  r2: number;
}

interface ModelsWorkspaceProps {
  metrics: TestMetric[];
  runs: ValRun[];
  overfit: OverfitTraces;
  naiveBaseline: NaiveBaselineStats;
  sameHour: SameHourSummary;
}

type ModelsTab = "leaderboard" | "benchmark";

export function ModelsWorkspace({ metrics, runs, overfit, naiveBaseline, sameHour }: ModelsWorkspaceProps) {
  const [tab, setTab] = useState<ModelsTab>("leaderboard");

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
            MODEL BENCHMARK WORKSPACE
          </p>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.2rem 0" }}>
            Fair Model Selection Without Overfitting
          </h1>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Switch between the final unseen test leaderboard and the 120-run validation overfitting proof.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Models Workspace Tabs"
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            overflow: "hidden",
            backgroundColor: "var(--bg)",
          }}
        >
          {(
            [
              { id: "leaderboard", label: "1 · Final 5-Model Test Leaderboard" },
              { id: "benchmark", label: "2 · Overfitting Proof & 120 Experiments" },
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
                  padding: "0.48rem 0.85rem",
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

      {tab === "leaderboard" && (
        <div className="page-enter">
          <Leaderboard metrics={metrics} naiveBaseline={naiveBaseline} sameHour={sameHour} />
        </div>
      )}

      {tab === "benchmark" && (
        <div className="page-enter">
          <Benchmark runs={runs} overfit={overfit} />
        </div>
      )}
    </div>
  );
}
