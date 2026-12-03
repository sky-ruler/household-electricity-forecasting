"use client";

import React from "react";
import type { FeatureInfo } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

export type LeakageScenario = "A" | "B" | "C";

interface FeatureRosterProps {
  features: FeatureInfo[];
  scenario: LeakageScenario;
  intensityCorr: number;
}

const GROUP_LABELS: { key: string; plainTitle: string; plainDesc: string }[] = [
  { key: "F1_lags_only", plainTitle: "Recent & Weekly Past Usage", plainDesc: "Power used 1h, 2h, 3h, 24h, and 7 days ago" },
  { key: "F2_lags_rolling", plainTitle: "Recent Trend & Volatility", plainDesc: "3-hour and 24-hour rolling averages & spread" },
  { key: "F4_all_23_features", plainTitle: "Past-Hour Appliance & Grid Clues", plainDesc: "Kitchen, laundry, heater/AC, voltage & reactive power" },
  { key: "F3_lags_rolling_calendar", plainTitle: "Target Time & Calendar Cycles", plainDesc: "Hour of day, weekday, weekend & month (known in advance)" },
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
      <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", fontWeight: 600 }}>
        Clues Available to the Model · Scenario {scenario}
      </div>

      {/* Cheating Current Sensor chip */}
      {scenario !== "C" && (
        <div
          style={{
            padding: "0.6rem 0.8rem",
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
              style={{
                fontWeight: 600,
                fontSize: "var(--text-sm)",
                textDecoration: scenario === "B" ? "line-through" : "none",
                color: scenario === "B" ? "var(--ink-muted)" : "var(--ink)",
              }}
            >
              Cheating Current Sensor
            </span>
            <TechPopover label="col & formula" title="Physics-Law Data Leakage">
              <div>Column: Global_intensity (same-hour)</div>
              <div>Pearson r = {intensityCorr.toFixed(6)}</div>
              <div>Formula: P ≈ V × I / 1000</div>
            </TechPopover>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              Measures electric current at the exact same hour we are trying to guess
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
            {scenario === "A" ? "LEAKY · cheating" : "REMOVED"}
          </span>
        </div>
      )}

      {/* 4-group plain-English feature roster */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
        {GROUP_LABELS.map(({ key, plainTitle, plainDesc }) => {
          const items = features.filter((f) => f.group === key);
          const isMutedInSameHour = !showPastLags && (key === "F1_lags_only" || key === "F2_lags_rolling");
          return (
            <div
              key={key}
              style={{
                padding: "0.55rem 0.7rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                opacity: isMutedInSameHour ? 0.45 : 1,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                <span style={{ fontWeight: 600, fontSize: "var(--text-xs)" }}>
                  {plainTitle}
                  <TechPopover label={`${items.length} cols`} title={`Group: ${key}`}>
                    {items.map((f) => (
                      <div key={f.name}>
                        • {f.name} ({f.unit}): {f.description}
                      </div>
                    ))}
                  </TechPopover>
                </span>
                <span className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                  {isMutedInSameHour ? "not used" : `${items.length} clues`}
                </span>
              </div>
              <div style={{ fontSize: "0.74rem", color: "var(--ink-muted)", marginTop: "0.2rem" }}>
                {plainDesc}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
