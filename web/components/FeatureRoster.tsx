"use client";

import React from "react";
import type { FeatureInfo } from "@/lib/data/schemas";

export type LeakageScenario = "A" | "B" | "C";

interface FeatureRosterProps {
  features: FeatureInfo[];
  scenario: LeakageScenario;
  intensityCorr: number;
}

const GROUP_LABELS: { key: string; title: string }[] = [
  { key: "F1_lags_only", title: "Autoregressive Lags (lag)" },
  { key: "F2_lags_rolling", title: "Rolling Windows (rolling)" },
  { key: "F4_all_23_features", title: "Past Hour Electrical (past_hour)" },
  { key: "F3_lags_rolling_calendar", title: "Target Calendar & Cyclical (calendar)" },
];

export function FeatureRoster({ features, scenario, intensityCorr }: FeatureRosterProps) {
  const showPastLags = scenario === "C";

  return (
    <div
      style={{
        padding: "var(--space-4)",
        backgroundColor: "var(--bg-elevated)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-3)",
      }}
    >
      <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
        ACTIVE FEATURE ROSTER · SCENARIO {scenario}
      </div>

      {/* Global_intensity channel chip: hatched vermillion in A, struck out in B, absent in C */}
      {scenario !== "C" && (
        <div
          style={{
            padding: "0.55rem 0.75rem",
            borderRadius: "var(--radius-sm)",
            border: scenario === "A" ? "1.5px solid var(--accent)" : "1px dashed var(--border)",
            background:
              scenario === "A"
                ? "repeating-linear-gradient(-45deg, rgba(184,74,39,0.12), rgba(184,74,39,0.12) 6px, transparent 6px, transparent 12px)"
                : "var(--bg-sunken)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <span
              className="mono-tabular"
              style={{
                fontWeight: 600,
                fontSize: "var(--text-sm)",
                textDecoration: scenario === "B" ? "line-through" : "none",
                color: scenario === "B" ? "var(--ink-muted)" : "var(--ink)",
              }}
            >
              Global_intensity (same-hour)
            </span>
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              r = {intensityCorr.toFixed(6)} · P ≈ V × I / 1000
            </div>
          </div>
          <span
            className="mono-tabular"
            style={{
              fontSize: "0.7rem",
              padding: "0.15rem 0.45rem",
              borderRadius: "var(--radius-sm)",
              backgroundColor: scenario === "A" ? "var(--accent)" : "var(--bg)",
              color: scenario === "A" ? "#fff" : "var(--ink-muted)",
              border: scenario === "A" ? "none" : "1px solid var(--border)",
            }}
          >
            {scenario === "A" ? "REJECTED · out of calibration" : "REMOVED"}
          </span>
        </div>
      )}

      {/* 4-group feature roster */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
        {GROUP_LABELS.map(({ key, title }) => {
          const items = features.filter((f) => f.group === key);
          const isMutedInSameHour = !showPastLags && (key === "F1_lags_only" || key === "F2_lags_rolling");
          return (
            <div
              key={key}
              style={{
                padding: "0.45rem 0.6rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                opacity: isMutedInSameHour ? 0.45 : 1,
              }}
            >
              <div
                className="mono-tabular"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--ink-muted)",
                  marginBottom: "0.3rem",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>{title}</span>
                <span>{isMutedInSameHour ? "not used (same-hour)" : `${items.length} cols`}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                {items.map((f) => (
                  <span
                    key={f.name}
                    title={`${f.description} (${f.unit})`}
                    className="mono-tabular"
                    style={{
                      fontSize: "0.72rem",
                      padding: "0.12rem 0.4rem",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: "var(--bg-sunken)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {f.name}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
