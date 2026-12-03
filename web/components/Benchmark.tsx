"use client";

import React, { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";
import type { OverfitTraces, ValRun } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface BenchmarkProps {
  runs: ValRun[];
  overfit: OverfitTraces;
}

type SortKey = "rmse" | "train_rmse" | "mae" | "r2" | "adjusted_r2";

export function Benchmark({ runs, overfit }: BenchmarkProps) {
  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [hoveredRun, setHoveredRun] = useState<ValRun | null>(runs[0] ?? null);
  const [viewTable, setViewTable] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("rmse");
  const [sortAsc, setSortAsc] = useState(true);

  const featureGroups = useMemo(() => {
    const uniq = Array.from(new Set(runs.map((r) => r.feature_group)));
    return ["ALL", ...uniq];
  }, [runs]);

  const bestRun = useMemo(() => {
    return runs.reduce((best, r) => (r.rmse < best.rmse ? r : best), runs[0]);
  }, [runs]);

  const worstUnpruned = useMemo(() => {
    const zeroTrain = runs.filter((r) => r.train_rmse === 0);
    if (zeroTrain.length === 0) return runs[runs.length - 1];
    return zeroTrain.reduce((worst, r) => (r.rmse > worst.rmse ? r : worst), zeroTrain[0]);
  }, [runs]);

  // Twin Sheets SVG paths (72h slice from 168h train & val windows for crisp readability)
  const twinSvg = useMemo(() => {
    const trPts = overfit.train_window.slice(0, 72);
    const vaPts = overfit.val_window.slice(0, 72);
    const w = 320;
    const h = 135;
    const padL = 28;
    const padR = 8;
    const padT = 12;
    const padB = 20;

    const maxY = Math.max(
      ...trPts.map((p) => Math.max(p.actual, p.unpruned_pred)),
      ...vaPts.map((p) => Math.max(p.actual, p.unpruned_pred)),
      1
    );
    const x = scaleLinear().domain([0, 71]).range([padL, w - padR]);
    const y = scaleLinear().domain([0, maxY]).range([h - padB, padT]);

    const makePaths = (pts: typeof trPts) => ({
      actual:
        d3Line<(typeof trPts)[number]>()
          .x((_, i) => x(i))
          .y((d) => y(d.actual))(pts) ?? "",
      unpruned:
        d3Line<(typeof trPts)[number]>()
          .x((_, i) => x(i))
          .y((d) => y(d.unpruned_pred))(pts) ?? "",
    });

    return { w, h, padL, padB, maxY, train: makePaths(trPts), val: makePaths(vaPts) };
  }, [overfit]);

  // 120-Run Generalization Map (Train RMSE vs Val RMSE)
  const scatterSvg = useMemo(() => {
    const w = 620;
    const h = 300;
    const padL = 48;
    const padR = 20;
    const padT = 18;
    const padB = 38;

    const maxCoord = Math.max(
      ...runs.map((r) => Math.max(r.train_rmse, r.rmse)),
      0.9
    );
    const x = scaleLinear().domain([0, maxCoord]).range([padL, w - padR]);
    const y = scaleLinear().domain([0, maxCoord]).range([h - padB, padT]);

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      maxCoord,
      x,
      y,
      diagX1: x(0),
      diagY1: y(0),
      diagX2: x(maxCoord),
      diagY2: y(maxCoord),
    };
  }, [runs]);

  const sortedRuns = useMemo(() => {
    const filtered = groupFilter === "ALL" ? runs : runs.filter((r) => r.feature_group === groupFilter);
    return [...filtered].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [runs, groupFilter, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(key !== "r2" && key !== "adjusted_r2");
    }
  };

  const overfitGap = overfit.unpruned_val_rmse - overfit.unpruned_train_rmse;
  const prunedGap = overfit.pruned_tree.val_rmse - overfit.pruned_tree.train_rmse;

  if (runs.length === 0 || !bestRun || !worstUnpruned) {
    return null;
  }

  return (
    <section
      data-section="benchmark"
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
            OVERFITTING &amp; VALIDATION BENCHMARK
            <TechPopover label="spec" title="Validation Benchmark Summary">
              <div>Total experiments: {runs.length} (30 configs × 4 feature groups)</div>
              <div>Best validation RMSE: {bestRun.rmse.toFixed(6)} kW ({bestRun.model_family}, {bestRun.feature_group})</div>
              <div>Unpruned DT: Train RMSE = {overfit.unpruned_train_rmse.toFixed(6)} → Val RMSE = {overfit.unpruned_val_rmse.toFixed(6)}</div>
            </TechPopover>
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            Unpruned Tree Memorizing vs. Pruned Tree Generalizing
          </h2>
          <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
            An unrestricted Decision Tree memorizes every training wiggle (0.00 kW error) but fails badly on new validation hours (+0.82 kW gap).
          </p>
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
          {viewTable ? "Hide 120-run table" : `View as table (${sortedRuns.length} runs)`}
        </button>
      </div>

      {/* Twin Sheets: Unpruned Decision Tree on Train vs Validation */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          marginBottom: "var(--space-6)",
        }}
      >
        <div
          className="mono-tabular"
          style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginBottom: "var(--space-3)" }}
        >
          TWIN SHEETS · UNPRUNED DECISION TREE (max_depth=None, min_samples_leaf=1)
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            gap: "var(--space-3)",
            alignItems: "center",
          }}
        >
          {/* Train Sheet */}
          <div>
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", justifyContent: "space-between" }}>
              <span>TRAIN SHEET (memorized)</span>
              <strong style={{ color: "var(--accent-ok)" }}>RMSE {overfit.unpruned_train_rmse.toFixed(6)} kW</strong>
            </div>
            <svg viewBox={`0 0 ${twinSvg.w} ${twinSvg.h}`} style={{ width: "100%", height: "auto" }}>
              <path d={twinSvg.train.actual} fill="none" stroke="var(--ink-muted)" strokeWidth="1.5" opacity="0.6" />
              <path d={twinSvg.train.unpruned} fill="none" stroke="var(--accent-ok)" strokeWidth="1.5" strokeDasharray="3 2" />
            </svg>
          </div>

          {/* Shared Vertical RMSE Ruler */}
          <div
            className="mono-tabular"
            style={{
              borderLeft: "1px dashed var(--accent)",
              borderRight: "1px dashed var(--accent)",
              padding: "0.5rem 0.6rem",
              textAlign: "center",
              fontSize: "0.72rem",
              color: "var(--accent)",
            }}
          >
            <div>GAP</div>
            <strong>+{overfitGap.toFixed(4)}</strong>
            <div>kW</div>
          </div>

          {/* Validation Sheet */}
          <div>
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", justifyContent: "space-between" }}>
              <span>VALIDATION SHEET (unseen)</span>
              <strong style={{ color: "var(--accent)" }}>RMSE {overfit.unpruned_val_rmse.toFixed(6)} kW</strong>
            </div>
            <svg viewBox={`0 0 ${twinSvg.w} ${twinSvg.h}`} style={{ width: "100%", height: "auto" }}>
              <path d={twinSvg.val.actual} fill="none" stroke="var(--ink-muted)" strokeWidth="1.5" opacity="0.6" />
              <path d={twinSvg.val.unpruned} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
            </svg>
          </div>
        </div>

        {/* Compact Pruned Counterpart */}
        <div
          style={{
            marginTop: "var(--space-3)",
            paddingTop: "var(--space-3)",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "0.5rem",
            fontSize: "var(--text-xs)",
          }}
        >
          <span>
            <strong>Pruned Tree Counterpart</strong>
            <TechPopover label="params" title="Pruned Decision Tree">
              <div>Feature group: {overfit.pruned_tree.feature_group}</div>
              <div>Hyperparameters: {overfit.pruned_tree.params}</div>
              <div>Train RMSE = {overfit.pruned_tree.train_rmse.toFixed(6)} kW</div>
              <div>Val RMSE = {overfit.pruned_tree.val_rmse.toFixed(6)} kW (R² = {overfit.pruned_tree.val_r2.toFixed(6)})</div>
            </TechPopover>
          </span>
          <span className="mono-tabular">
            Train <strong>{overfit.pruned_tree.train_rmse.toFixed(2)} kW</strong> → Val{" "}
            <strong style={{ color: "var(--accent-cool)" }}>{overfit.pruned_tree.val_rmse.toFixed(2)} kW</strong> (gap +
            {prunedGap.toFixed(2)} kW)
          </span>
        </div>
      </div>

      {/* 120-Run Generalization Map */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <p style={{ margin: "0 0 0.5rem 0", fontSize: "var(--text-sm)", fontWeight: 500 }}>
          120 Experiments: Training vs. Validation Error — models near the dashed diagonal generalize well; dots at x = 0 overfit.
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "var(--space-2)",
            marginBottom: "var(--space-3)",
          }}
        >
          <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Filter by predictor group (blue = best {bestRun.rmse.toFixed(2)} kW, red = unpruned)
          </span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {featureGroups.map((fg) => {
              const active = groupFilter === fg;
              return (
                <button
                  key={fg}
                  type="button"
                  onClick={() => setGroupFilter(fg)}
                  className="mono-tabular"
                  style={{
                    padding: "0.2rem 0.5rem",
                    fontSize: "0.7rem",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                    backgroundColor: active ? "var(--accent-cool)" : "var(--bg)",
                    color: active ? "#fff" : "var(--ink)",
                    cursor: "pointer",
                  }}
                >
                  {fg}
                </button>
              );
            })}
          </div>
        </div>

        <svg viewBox={`0 0 ${scatterSvg.w} ${scatterSvg.h}`} style={{ width: "100%", height: "auto" }}>
          {/* 45-degree no-gap diagonal */}
          <line
            x1={scatterSvg.diagX1}
            y1={scatterSvg.diagY1}
            x2={scatterSvg.diagX2}
            y2={scatterSvg.diagY2}
            stroke="var(--ink-muted)"
            strokeDasharray="4 4"
            strokeWidth="1.2"
          />
          <text x={scatterSvg.w - 130} y={scatterSvg.padT + 14} fontSize="10" fill="var(--ink-muted)" className="mono-tabular">
            45° zero-gap line
          </text>

          {/* Dimension line from worst unpruned tree at x=0 to diagonal */}
          <line
            x1={scatterSvg.x(worstUnpruned.train_rmse)}
            y1={scatterSvg.y(worstUnpruned.rmse)}
            x2={scatterSvg.x(worstUnpruned.rmse)}
            y2={scatterSvg.y(worstUnpruned.rmse)}
            stroke="var(--accent)"
            strokeDasharray="3 2"
            strokeWidth="1.2"
          />

          {/* Axes labels */}
          <text x={scatterSvg.w / 2} y={scatterSvg.h - 6} textAnchor="middle" fontSize="10" fill="var(--ink-muted)" className="mono-tabular">
            Train RMSE (kW)
          </text>
          <text
            x={14}
            y={scatterSvg.h / 2}
            textAnchor="middle"
            fontSize="10"
            fill="var(--ink-muted)"
            transform={`rotate(-90 14 ${scatterSvg.h / 2})`}
            className="mono-tabular"
          >
            Val RMSE (kW)
          </text>

          {runs.map((r, i) => {
            const matches = groupFilter === "ALL" || r.feature_group === groupFilter;
            const isBest = r === bestRun;
            const isUnprunedZero = r.train_rmse === 0;
            const fill = isBest ? "var(--accent-cool)" : isUnprunedZero ? "var(--accent)" : "var(--ink)";
            return (
              <circle
                key={`${r.model_family}-${r.feature_group}-${r.params}-${i}`}
                cx={scatterSvg.x(r.train_rmse)}
                cy={scatterSvg.y(r.rmse)}
                r={isBest || isUnprunedZero ? 5.5 : 3.8}
                fill={fill}
                opacity={matches ? (isBest || isUnprunedZero ? 0.95 : 0.65) : 0.15}
                style={{ cursor: "pointer" }}
                tabIndex={0}
                onMouseEnter={() => setHoveredRun(r)}
                onFocus={() => setHoveredRun(r)}
              />
            );
          })}
        </svg>

        {hoveredRun && (
          <div
            className="mono-tabular"
            style={{
              marginTop: "var(--space-2)",
              padding: "0.45rem 0.65rem",
              backgroundColor: "var(--bg-sunken)",
              borderRadius: "var(--radius-sm)",
              fontSize: "var(--text-xs)",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.5rem",
            }}
          >
            <span>
              <strong>{hoveredRun.model_family}</strong> · {hoveredRun.feature_group} · {hoveredRun.params}
            </span>
            <span>
              Train {hoveredRun.train_rmse.toFixed(4)} | Val <strong>{hoveredRun.rmse.toFixed(6)}</strong> | Adj R²{" "}
              {hoveredRun.adjusted_r2.toFixed(4)}
            </span>
          </div>
        )}
      </div>

      {/* Sortable 120-run table */}
      {viewTable && (
        <div
          style={{
            marginTop: "var(--space-4)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            overflowX: "auto",
            maxHeight: "360px",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-xs)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.4rem" }}>Model</th>
                <th style={{ padding: "0.4rem" }}>Feature Group</th>
                <th style={{ padding: "0.4rem" }}>Params</th>
                {(
                  [
                    ["train_rmse", "Train RMSE"],
                    ["mae", "Val MAE"],
                    ["rmse", "Val RMSE"],
                    ["r2", "Val R²"],
                    ["adjusted_r2", "Adj R²"],
                  ] as [SortKey, string][]
                ).map(([k, lbl]) => (
                  <th
                    key={k}
                    onClick={() => handleSort(k)}
                    style={{ padding: "0.4rem", cursor: "pointer", textDecoration: "underline" }}
                  >
                    {lbl} {sortKey === k ? (sortAsc ? "↑" : "↓") : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedRuns.map((r, idx) => (
                <tr key={idx} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.35rem" }}>{r.model_family}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.feature_group}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.params}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.train_rmse.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.mae.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.rmse.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.r2.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.35rem" }}>{r.adjusted_r2.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
