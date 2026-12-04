"use client";

import React, { useMemo, useState } from "react";
import type { SameHourSummary, TestMetric } from "@/lib/data/schemas";
import type { NaiveBaselineStats } from "./ModelsWorkspace";
import { TechPopover } from "./TechPopover";

interface LeaderboardProps {
  metrics: TestMetric[];
  naiveBaseline: NaiveBaselineStats;
  sameHour: SameHourSummary;
}

type MetricKey = "MAE" | "MSE" | "RMSE" | "R2" | "Adjusted_R2";

export function Leaderboard({ metrics, naiveBaseline, sameHour }: LeaderboardProps) {
  const [activeMetric, setActiveMetric] = useState<MetricKey>("RMSE");
  const [zoomed, setZoomed] = useState(false);
  const [viewTable, setViewTable] = useState(false);

  const higherIsBetter = activeMetric === "R2" || activeMetric === "Adjusted_R2";

  const sorted = useMemo(() => {
    return [...metrics].sort((a, b) =>
      higherIsBetter ? b[activeMetric] - a[activeMetric] : a[activeMetric] - b[activeMetric]
    );
  }, [metrics, activeMetric, higherIsBetter]);

  const comparison = useMemo(() => {
    const hgb = metrics.find((m) => m.model.includes("HistGradientBoosting")) ?? sorted[0];
    const rf = metrics.find((m) => m.model.includes("RandomForest")) ?? sorted[1];
    const vals = sorted.map((m) => m[activeMetric]);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const floor = zoomed ? Math.max(0, minVal * 0.85) : 0;
    const ceil = maxVal * 1.05;
    return {
      hgb,
      rf,
      deltaRmse: hgb.RMSE - rf.RMSE,
      deltaR2: hgb.R2 - rf.R2,
      floor,
      ceil,
    };
  }, [metrics, sorted, activeMetric, zoomed]);

  return (
    <section
      data-section="leaderboard"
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
            SECONDARY BENCHMARK · 1-HOUR-AHEAD FUTURE FORECASTING
            <TechPopover label="spec" title="Secondary 1h-Ahead Test Evaluation (test_1h)">
              <div>Evaluated ONCE on {comparison.hgb.test_rows.toLocaleString("en-US")} unseen test hours</div>
              <div>Trained on {comparison.hgb.train_split}</div>
              <div>Winner: {comparison.hgb.model}</div>
              <div>RMSE = {comparison.hgb.RMSE.toFixed(6)} kW | MAE = {comparison.hgb.MAE.toFixed(6)} kW</div>
              <div>R² = {comparison.hgb.R2.toFixed(6)} | Adj R² = {comparison.hgb.Adjusted_R2.toFixed(6)}</div>
            </TechPopover>
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            5 Final Models Ranked on Unseen Test Data
          </h2>
          <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
            Sequential tree boosting (HistGradientBoosting) wins with {comparison.hgb.RMSE.toFixed(2)} kW error ({comparison.hgb.R2.toFixed(2)} R²), beating Random Forest and Linear models.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
          {(["RMSE", "MAE", "MSE", "R2", "Adjusted_R2"] as MetricKey[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setActiveMetric(m)}
              className="mono-tabular"
              style={{
                padding: "0.35rem 0.6rem",
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: activeMetric === m ? "var(--accent-cool)" : "var(--bg-elevated)",
                color: activeMetric === m ? "#fff" : "var(--ink)",
                cursor: "pointer",
              }}
            >
              {m === "Adjusted_R2" ? "Adj R²" : m}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="mono-tabular"
            style={{
              padding: "0.35rem 0.6rem",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: zoomed ? "var(--accent)" : "var(--bg-elevated)",
              color: zoomed ? "#fff" : "var(--ink)",
              cursor: "pointer",
            }}
          >
            {zoomed ? "Axis: Zoomed (//)" : "Axis: Zero-based"}
          </button>
          <button
            type="button"
            onClick={() => setViewTable((v) => !v)}
            className="mono-tabular"
            style={{
              padding: "0.35rem 0.6rem",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            {viewTable ? "Hide table" : "View as table"}
          </button>
        </div>
      </div>

      {/* Co-Primary 87.9% R² Same-Hour Non-Leaky Model Callout */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--accent-ok)",
          borderLeft: "4px solid var(--accent-ok)",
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
          <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-ok)", fontWeight: 700 }}>
            PRIMARY MODEL · SAME-HOUR ESTIMATION ({(sameHour.R2 * 100).toFixed(1)}% R², NO GLOBAL_INTENSITY)
            <TechPopover label="spec" title="Same-Hour Non-Leaky Test Specs">
              <div>Model: {sameHour.model}</div>
              <div>Features: {sameHour.n_features} (sub-meters, voltage, reactive power, sub_sum, volt_reac, cyclical calendar)</div>
              <div>Test Rows: {sameHour.test_rows.toLocaleString("en-US")} unseen hours</div>
              <div>R² = {sameHour.R2.toFixed(6)} | Adj R² = {sameHour.Adjusted_R2.toFixed(6)}</div>
              <div>RMSE = {sameHour.RMSE.toFixed(6)} kW | MAE = {sameHour.MAE.toFixed(6)} kW</div>
            </TechPopover>
          </div>
          <p style={{ margin: "0.25rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)", maxWidth: "62ch" }}>
            When estimating total power in the current hour from sub-meters, voltage, reactive power, and time—without leaking{" "}
            <code>Global_intensity</code>—our tuned {sameHour.n_features}-feature HistGradientBoosting reaches{" "}
            <strong>{(sameHour.R2 * 100).toFixed(1)}% accuracy</strong>.
          </p>
        </div>

        <div style={{ display: "flex", gap: "var(--space-4)", flexWrap: "wrap" }}>
          <div>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>TEST R²</div>
            <div className="mono-tabular" style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--accent-ok)" }}>
              {sameHour.R2.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>TEST RMSE</div>
            <div className="mono-tabular" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              {sameHour.RMSE.toFixed(3)} kW
            </div>
          </div>
          <div>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>TEST MAE</div>
            <div className="mono-tabular" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              {sameHour.MAE.toFixed(3)} kW
            </div>
          </div>
        </div>
      </div>

      {/* Naive Persistence Baseline Comparison Callout */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-sunken)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          marginBottom: "var(--space-5)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "var(--space-4)",
          alignItems: "center",
        }}
      >
        <div>
          <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", fontWeight: 700 }}>
            NAIVE PERSISTENCE BASELINE
            <TechPopover label="spec" title="Naive Persistence Formula">
              <div>Formula: ŷ(t+1) = y(t) (using lag_1h)</div>
              <div>Evaluated across {naiveBaseline.count.toLocaleString("en-US")} unseen test hours</div>
              <div>Naive RMSE = {naiveBaseline.rmse.toFixed(6)} kW</div>
              <div>Naive MAE = {naiveBaseline.mae.toFixed(6)} kW</div>
              <div>Naive R² = {naiveBaseline.r2.toFixed(6)}</div>
            </TechPopover>
          </div>
          <p style={{ margin: "0.25rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Simply guessing &ldquo;next hour = previous hour&rdquo; gives{" "}
            <strong className="mono-tabular">{naiveBaseline.rmse.toFixed(3)} kW</strong> RMSE and{" "}
            <strong className="mono-tabular">{naiveBaseline.r2.toFixed(3)}</strong> R².
          </p>
        </div>

        <div style={{ display: "flex", gap: "var(--space-4)", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <div>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
              RMSE IMPROVEMENT
            </div>
            <div className="mono-tabular" style={{ fontSize: "var(--text-base)", fontWeight: 700, color: "var(--accent-ok)" }}>
              −{(((naiveBaseline.rmse - comparison.hgb.RMSE) / naiveBaseline.rmse) * 100).toFixed(1)}% error
            </div>
          </div>
          <div>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
              MAE IMPROVEMENT
            </div>
            <div className="mono-tabular" style={{ fontSize: "var(--text-base)", fontWeight: 700, color: "var(--accent-ok)" }}>
              −{(((naiveBaseline.mae - comparison.hgb.MAE) / naiveBaseline.mae) * 100).toFixed(1)}% error
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal bars */}
      <div
        style={{
          padding: "var(--space-5)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        {zoomed && (
          <div className="mono-tabular" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
            {"//"} AXIS BREAK ACTIVE — zoomed from {comparison.floor.toFixed(3)} to {comparison.ceil.toFixed(3)}
          </div>
        )}

        {sorted.map((row) => {
          const isWinner = row.model.includes("HistGradientBoosting");
          const val = row[activeMetric];
          const pct = Math.max(
            4,
            ((val - comparison.floor) / Math.max(0.0001, comparison.ceil - comparison.floor)) * 100
          );

          return (
            <div key={row.model}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "var(--text-sm)",
                  marginBottom: "0.25rem",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <strong>{row.model}</strong>
                  {isWinner && (
                    <span
                      className="mono-tabular"
                      style={{
                        fontSize: "0.68rem",
                        padding: "0.1rem 0.4rem",
                        borderRadius: "var(--radius-sm)",
                        backgroundColor: "var(--accent-cool)",
                        color: "#fff",
                      }}
                    >
                      winner
                    </span>
                  )}
                </span>
                <span className="mono-tabular" style={{ fontWeight: isWinner ? 700 : 400 }}>
                  {val.toFixed(6)}
                </span>
              </div>
              <div style={{ height: "16px", backgroundColor: "var(--bg-sunken)", borderRadius: "4px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${Math.min(100, pct)}%`,
                    height: "100%",
                    borderRadius: "4px",
                    backgroundColor: isWinner ? "var(--accent-cool)" : "transparent",
                    border: isWinner ? "none" : "1.5px solid var(--ink-muted)",
                    transition: "width var(--dur-med) var(--ease-instrument)",
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* Runtime-computed HGB vs RF dimension line + margin notes */}
        <div
          style={{
            marginTop: "var(--space-2)",
            paddingTop: "var(--space-3)",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "var(--space-3)",
            fontSize: "var(--text-xs)",
            color: "var(--ink-muted)",
          }}
        >
          <span className="mono-tabular">
            <strong>HGB vs. RandomForest:</strong> Δ RMSE = {comparison.deltaRmse.toFixed(6)} kW | Δ R² = +
            {comparison.deltaR2.toFixed(6)}
          </span>
          <span>
            Note: Winner R² (<strong>{comparison.hgb.R2.toFixed(6)}</strong>) links directly to{" "}
            <a href="#leakage-lab" style={{ color: "var(--accent)" }}>
              §3 Leakage Lab
            </a>
            ; DecisionTree here is the pruned config (<code>depth=8, leaf=50</code>), not the unpruned tree from §4.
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
                <th style={{ padding: "0.45rem" }}>Model</th>
                <th style={{ padding: "0.45rem" }}>MAE (kW)</th>
                <th style={{ padding: "0.45rem" }}>MSE (kW²)</th>
                <th style={{ padding: "0.45rem" }}>RMSE (kW)</th>
                <th style={{ padding: "0.45rem" }}>R²</th>
                <th style={{ padding: "0.45rem" }}>Adj R²</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((m) => (
                <tr key={m.model} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.45rem" }}>{m.model}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{m.MAE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{m.MSE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{m.RMSE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{m.R2.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{m.Adjusted_R2.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Plain-English Metric Interpreter Card */}
      <div
        style={{
          marginTop: "var(--space-5)",
          padding: "var(--space-5)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderLeft: "4px solid var(--accent-cool)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: "0 0 0.65rem 0" }}>
          What do these results mean?
        </h3>
        <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "var(--text-sm)", color: "var(--ink)" }}>
          <li>
            <strong>Primary Same-Hour Accuracy (R² = {sameHour.R2.toFixed(2)}):</strong> Explains{" "}
            <strong>{(sameHour.R2 * 100).toFixed(1)}%</strong> of hourly power variation using {sameHour.n_features} non-leaky inputs (RMSE{" "}
            <strong>{sameHour.RMSE.toFixed(2)} kW</strong>, MAE <strong>{sameHour.MAE.toFixed(2)} kW</strong>, zero <code>Global_intensity</code>).
          </li>
          <li>
            <strong>Secondary 1-Hour-Ahead Accuracy (R² = {comparison.hgb.R2.toFixed(2)}):</strong> Forecasting{" "}
            <strong>1 hour into the future</strong> achieves <strong>{(comparison.hgb.R2 * 100).toFixed(1)}%</strong> R² (MAE{" "}
            <strong>{comparison.hgb.MAE.toFixed(2)} kW</strong>, RMSE <strong>{comparison.hgb.RMSE.toFixed(2)} kW</strong>) without weather or occupancy data.
          </li>
          <li>
            <strong>vs. Naive Baseline (1h-Ahead):</strong> Compared with simply guessing &ldquo;next hour = previous hour&rdquo; (RMSE{" "}
            {naiveBaseline.rmse.toFixed(2)} kW, MAE {naiveBaseline.mae.toFixed(2)} kW), our model cuts RMSE by{" "}
            <strong>{(((naiveBaseline.rmse - comparison.hgb.RMSE) / naiveBaseline.rmse) * 100).toFixed(1)}%</strong> and MAE by{" "}
            <strong>{(((naiveBaseline.mae - comparison.hgb.MAE) / naiveBaseline.mae) * 100).toFixed(1)}%</strong>.
          </li>
        </ul>
      </div>
    </section>
  );
}
