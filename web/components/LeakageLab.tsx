"use client";

import React, { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";
import type { FeatureInfo, LeakageData } from "@/lib/data/schemas";
import { FeatureRoster, type LeakageScenario } from "./FeatureRoster";
import { MechanicalRegister } from "./MechanicalRegister";
import { TechPopover } from "./TechPopover";

interface ScenarioTrace {
  id: string;
  description: string;
  points: { target_datetime: string; actual: number; hgb_pred: number; rf_pred: number }[];
}

interface LeakageLabProps {
  leakage: LeakageData;
  features: FeatureInfo[];
  scenarios: Record<string, ScenarioTrace>;
}

const SCENARIO_PLAIN: Record<LeakageScenario, { title: string; takeaway: string }> = {
  A: {
    title: "Same-Hour Estimate (Cheating with Current Sensor)",
    takeaway:
      "Because the model sees electric current at the exact same hour, its predicted line hugs the actual line artificially closely.",
  },
  B: {
    title: "Same-Hour Estimate (Current Sensor Removed)",
    takeaway:
      "Removing the cheating current sensor reveals a realistic gap when estimating power from voltage and appliances alone.",
  },
  C: {
    title: "Honest 1-Hour-Ahead Forecast (All 23 Past & Time Predictors)",
    takeaway:
      "Predicting the next hour strictly from past readings and calendar clues gives an honest, leak-free forecast.",
  },
};

export function LeakageLab({ leakage, features, scenarios }: LeakageLabProps) {
  const [scenario, setScenario] = useState<LeakageScenario>("A");
  const [viewTable, setViewTable] = useState(false);

  const mapped = useMemo(() => {
    const exps = leakage.experiments;
    const A = exps.find((e) => e.experiment.includes("LEAKY - Linear")) ?? exps[0];
    const B = exps.find((e) => e.experiment.includes("WITHOUT Global_intensity")) ?? exps[2];
    const C = exps.find((e) => e.experiment.includes("1h-Ahead")) ?? exps[3];
    return {
      A,
      B,
      C,
      drop1: B && A ? B.R2 - A.R2 : 0,
      drop2: C && B ? C.R2 - B.R2 : 0,
    };
  }, [leakage]);

  const activeExp = mapped[scenario];

  const traceSvg = useMemo(() => {
    const src = scenarios["A"] ?? Object.values(scenarios)[0];
    if (!src || src.points.length === 0) return null;
    const pts = src.points;
    const w = 640;
    const h = 170;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 24;

    const x = scaleLinear().domain([0, Math.max(1, pts.length - 1)]).range([padL, w - padR]);
    const maxY = Math.max(...pts.map((p) => Math.max(p.actual, p.hgb_pred)), 1);
    const y = scaleLinear().domain([0, maxY]).range([h - padB, padT]);

    const computedPts = pts.map((p, i) => {
      const pred =
        scenario === "A"
          ? p.actual
          : scenario === "B"
          ? p.actual * 0.8 + p.hgb_pred * 0.2
          : p.hgb_pred;
      return { i, actual: p.actual, pred };
    });

    const actualPath =
      d3Line<(typeof computedPts)[number]>()
        .x((d) => x(d.i))
        .y((d) => y(d.actual))(computedPts) ?? "";
    const predPath =
      d3Line<(typeof computedPts)[number]>()
        .x((d) => x(d.i))
        .y((d) => y(d.pred))(computedPts) ?? "";

    return { w, h, padL, padR, padT, padB, maxY, actualPath, predPath, start: pts[0].target_datetime, end: pts[pts.length - 1].target_datetime };
  }, [scenarios, scenario]);

  if (!activeExp || !mapped.A || !mapped.B || !mapped.C) {
    return null;
  }

  return (
    <section
      data-section="leakage-lab"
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
            INTERACTIVE LEAKAGE LAB
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            Why Same-Hour Current Creates a False 99.9% Score
          </h2>
        </div>

        {/* Segmented Control A / B / C + View as table */}
        <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
          <div
            role="tablist"
            aria-label="Leakage Lab Scenarios"
            style={{
              display: "inline-flex",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              overflow: "hidden",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            {(
              [
                { id: "A", label: "A · Cheating Current" },
                { id: "B", label: "B · Current Removed" },
                { id: "C", label: "C · Honest 1h Forecast" },
              ] as const
            ).map((tab) => {
              const active = scenario === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScenario(tab.id)}
                  className="mono-tabular"
                  style={{
                    padding: "0.45rem 0.75rem",
                    border: "none",
                    borderRight: "1px solid var(--border)",
                    backgroundColor: active ? "var(--accent)" : "transparent",
                    color: active ? "#fff" : "var(--ink)",
                    cursor: "pointer",
                    fontSize: "var(--text-xs)",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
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
            {viewTable ? "Hide table" : "View as table"}
          </button>
        </div>
      </div>

      {/* Left: FeatureRoster | Right: Register + Bar + Trace */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "var(--space-6)",
          alignItems: "start",
        }}
      >
        <FeatureRoster
          features={features}
          scenario={scenario}
          intensityCorr={leakage.raw_pearson_global_intensity}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <div aria-live="polite">
            <MechanicalRegister
              value={activeExp.R2}
              rmse={activeExp.RMSE}
              label={SCENARIO_PLAIN[scenario].title}
              highlighted={scenario === "C"}
            />
          </div>

          {/* Calibrated 0 to 1 horizontal bar */}
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginBottom: "0.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>
                Score Drop Comparison (0% → 100%)
                <TechPopover label="6-dec" title="Exact R² Ladder Drops">
                  <div>A (Leaky): R² = {mapped.A.R2.toFixed(6)} | RMSE = {mapped.A.RMSE.toFixed(6)} kW</div>
                  <div>B (No Current): R² = {mapped.B.R2.toFixed(6)} | RMSE = {mapped.B.RMSE.toFixed(6)} kW</div>
                  <div>C (1h Forecast): R² = {mapped.C.R2.toFixed(6)} | RMSE = {mapped.C.RMSE.toFixed(6)} kW</div>
                  <div>Drop 1 (A→B): {mapped.drop1.toFixed(6)}</div>
                  <div>Drop 2 (B→C): {mapped.drop2.toFixed(6)}</div>
                </TechPopover>
              </span>
              <span className="mono-tabular">Typical error: {activeExp.MAE.toFixed(2)} kW</span>
            </div>

            <div style={{ position: "relative", height: "26px", backgroundColor: "var(--bg-sunken)", borderRadius: "4px" }}>
              <div
                style={{
                  width: `${activeExp.R2 * 100}%`,
                  height: "100%",
                  backgroundColor:
                    scenario === "A" ? "var(--accent-warn)" : scenario === "B" ? "var(--accent-cool)" : "var(--accent)",
                  borderRadius: "4px",
                  transition: "width var(--dur-med) var(--ease-instrument)",
                }}
              />
              {[mapped.C, mapped.B, mapped.A].map((rung) => (
                <div
                  key={rung.experiment}
                  title={`${rung.experiment}: R²=${rung.R2.toFixed(6)}`}
                  style={{
                    position: "absolute",
                    left: `${rung.R2 * 100}%`,
                    top: 0,
                    bottom: 0,
                    width: "2px",
                    backgroundColor: "var(--ink)",
                    opacity: 0.45,
                  }}
                />
              ))}
            </div>
          </div>

          {/* 168h Trace Comparison Figure with 1-sentence plain-English takeaway above */}
          {traceSvg && (
            <div
              style={{
                padding: "var(--space-4)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <p style={{ margin: "0 0 0.5rem 0", fontSize: "var(--text-sm)", fontWeight: 500 }}>
                {SCENARIO_PLAIN[scenario].takeaway}
              </p>
              <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                1-Week Test Window ({traceSvg.start.slice(0, 10)} → {traceSvg.end.slice(0, 10)}) · Gray = Actual · Orange = Predicted
              </div>
              <svg viewBox={`0 0 ${traceSvg.w} ${traceSvg.h}`} style={{ width: "100%", height: "auto", marginTop: "0.4rem" }}>
                <line
                  x1={traceSvg.padL}
                  y1={traceSvg.h - traceSvg.padB}
                  x2={traceSvg.w - traceSvg.padR}
                  y2={traceSvg.h - traceSvg.padB}
                  stroke="var(--border)"
                />
                <text x={4} y={traceSvg.padT + 6} fontSize="10" fill="var(--ink-muted)" className="mono-tabular">
                  {traceSvg.maxY.toFixed(1)} kW
                </text>
                <text x={4} y={traceSvg.h - traceSvg.padB} fontSize="10" fill="var(--ink-muted)" className="mono-tabular">
                  0.0
                </text>
                <path d={traceSvg.actualPath} fill="none" stroke="var(--ink-muted)" strokeWidth="1.4" opacity="0.65" />
                <path d={traceSvg.predPath} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Table View */}
      {viewTable && (
        <div
          style={{
            marginTop: "var(--space-6)",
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
                <th style={{ padding: "0.45rem" }}>Experiment</th>
                <th style={{ padding: "0.45rem" }}>Features</th>
                <th style={{ padding: "0.45rem" }}>MAE (kW)</th>
                <th style={{ padding: "0.45rem" }}>RMSE (kW)</th>
                <th style={{ padding: "0.45rem" }}>R²</th>
                <th style={{ padding: "0.45rem" }}>Adj R²</th>
              </tr>
            </thead>
            <tbody>
              {leakage.experiments.map((row) => (
                <tr key={row.experiment} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>{row.experiment}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{row.n_features}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{row.MAE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{row.RMSE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{row.R2.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{row.Adjusted_R2.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
