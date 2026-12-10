"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, ChevronUp, Maximize2, X } from "lucide-react";
import type { Model3DItem } from "@/components/ModelCompare3D";

const ModelCompare3D = dynamic(
  () => import("@/components/ModelCompare3D").then((m) => m.ModelCompare3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[300px] sm:h-[330px] rounded-lg border border-[#1E2530] bg-[#0F1318] flex items-center justify-center text-xs font-mono text-[#6B7280]">
        Loading 3D Model Landscape...
      </div>
    ),
  }
);

interface TestMetric {
  model: string;
  train_split: string;
  test_rows: number;
  n_features: number;
  MAE: number;
  MSE: number;
  RMSE: number;
  R2: number;
  Adjusted_R2: number;
}

interface ValRun {
  model_family: string;
  feature_group: string;
  n_features: number;
  params: string;
  RMSE: number;
  MAE: number;
  R2: number;
  Adjusted_R2: number;
}

interface SameHourSummary {
  model: string;
  test_rows: number;
  n_features: number;
  MAE: number;
  MSE: number;
  RMSE: number;
  R2: number;
  Adjusted_R2: number;
}

const PLOTS = [
  {
    src: "/figures/01_consumption_over_time.png",
    title: "1. Consumption Over Time (Daily Mean, Training Split)",
    axis: "X: Date (2006–2009) · Y: Daily Mean Active Power (kW)",
    caption: "Shows winter heating peaks and multi-day meter outage gaps across the training timeline.",
  },
  {
    src: "/figures/02_hourly_monthly_profile.png",
    title: "2. Hourly & Monthly Consumption Profile",
    axis: "X: Hour (0–23) / Month (1–12) · Y: Mean Power (kW)",
    caption: "Captures morning/evening household peaks and strong winter vs summer seasonality.",
  },
  {
    src: "/figures/03_actual_vs_predicted.png",
    title: "3. Actual vs. Predicted Scatter (Held-Out Test)",
    axis: "X: Actual Power (kW) · Y: Predicted Power (kW)",
    caption: "Compares 1h-ahead HistGradientBoosting predictions against actual kW around the y = x diagonal.",
  },
  {
    src: "/figures/04_correlation_heatmap.png",
    title: "4. Feature Correlation Heatmap (Training Split)",
    axis: "Pearson r across power, sub-meters, voltage & lags",
    caption: "Highlights lag autocorrelation and the near-1.0 physical identity with Global_intensity.",
  },
  {
    src: "/figures/05_residual_distribution.png",
    title: "5. Residual Distribution (Actual − Predicted)",
    axis: "X: Residual Error (kW) · Y: Count of Test Hours",
    caption: "Residuals center near zero (-0.0237 kW mean) with positive skew on sudden appliance spikes.",
  },
  {
    src: "/figures/06_model_comparison_bar.png",
    title: "6. Model Comparison Bar Chart (Test Set)",
    axis: "X: Error / Variance Metric · Y: Model Family",
    caption: "HistGradientBoosting achieves the lowest test RMSE (0.4441 kW) among all 1h-ahead models.",
  },
];

const SHORT_NAMES: Record<string, string> = {
  "HistGradientBoosting (winner)": "HGB 1h",
  "RandomForest (100 trees, depth=18, leaf=10)": "RF",
  "DecisionTree (depth=8, leaf=50)": "DT",
  "Ridge (alpha=10)": "Ridge",
  LinearRegression: "Linear",
};

export default function ModelsPage() {
  const [testMetrics, setTestMetrics] = useState<TestMetric[]>([]);
  const [valRuns, setValRuns] = useState<ValRun[]>([]);
  const [sameHour, setSameHour] = useState<SameHourSummary | null>(null);
  const [selected3D, setSelected3D] = useState(0);
  const [activePlot, setActivePlot] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [showRawTables, setShowRawTables] = useState(false);
  const [fgFilter, setFgFilter] = useState("ALL");

  useEffect(() => {
    fetch("/data/test_metrics.json").then((r) => r.json()).then(setTestMetrics).catch(() => {});
    fetch("/data/val_benchmark.json").then((r) => r.json()).then(setValRuns).catch(() => {});
    fetch("/data/same_hour_summary.json").then((r) => r.json()).then(setSameHour).catch(() => {});
  }, []);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen]);

  const compareList = useMemo(() => {
    const list: Array<{
      label: string;
      shortLabel: string;
      track: string;
      n_features: number;
      MAE: number;
      MSE: number;
      RMSE: number;
      R2: number;
      Adjusted_R2: number;
    }> = [];
    if (sameHour) {
      list.push({
        label: "Any-Day/Time Ensemble (30 feats)",
        shortLabel: "Ensemble",
        track: "Same-Hour (No Global_intensity)",
        n_features: sameHour.n_features,
        MAE: sameHour.MAE,
        MSE: sameHour.MSE,
        RMSE: sameHour.RMSE,
        R2: sameHour.R2,
        Adjusted_R2: sameHour.Adjusted_R2,
      });
    }
    testMetrics.forEach((m) => {
      list.push({
        label: m.model,
        shortLabel: SHORT_NAMES[m.model] ?? m.model.split(" ")[0],
        track: "1h-Ahead Forecast",
        n_features: m.n_features,
        MAE: m.MAE,
        MSE: m.MSE,
        RMSE: m.RMSE,
        R2: m.R2,
        Adjusted_R2: m.Adjusted_R2,
      });
    });
    return list;
  }, [sameHour, testMetrics]);

  const items3D: Model3DItem[] = useMemo(
    () =>
      compareList.map((c) => ({
        id: c.label,
        shortLabel: c.shortLabel,
        R2: c.R2,
        RMSE: c.RMSE,
        MAE: c.MAE,
      })),
    [compareList]
  );

  // Best validation run per feature group (F1 -> F4)
  const progression = useMemo(() => {
    const order = [
      { key: "F1_lags_only", label: "F1 · Lags Only", feats: 5 },
      { key: "F2_lags_rolling", label: "F2 · + Rolling", feats: 8 },
      { key: "F3_lags_rolling_calendar", label: "F3 · + Calendar", feats: 18 },
      { key: "F4_all_23_features", label: "F4 · + Sub-meters & V", feats: 23 },
    ];
    return order.map((g) => {
      const subset = valRuns.filter((r) => r.feature_group === g.key);
      const best = subset.reduce<ValRun | null>(
        (acc, cur) => (!acc || cur.RMSE < acc.RMSE ? cur : acc),
        null
      );
      return { ...g, best };
    });
  }, [valRuns]);

  const activeModel = compareList[selected3D] ?? compareList[0];
  const currentPlot = PLOTS[activePlot];
  const filteredVal = (fgFilter === "ALL" ? valRuns : valRuns.filter((r) => r.feature_group === fgFilter)).slice(0, 20);

  return (
    <div className="space-y-12">
      <header className="space-y-2 border-b border-[#1E2530] pb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
          Models, 3D Comparison & 6 Required Plots
        </h1>
        <p className="text-sm text-[#9CA3AF] max-w-[65ch]">
          Every model evaluated on held-out test data across all 5 required metrics (MAE, MSE, RMSE, R², Adjusted R²).
        </p>
      </header>

      {/* Dual-Track Summary Strip */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl border border-emerald-500/30 bg-[#12161C] space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 font-semibold">TRACK A · ANY-DAY / TIME (PRIMARY)</span>
            <span className="text-[#9CA3AF]">30 features · n = 4,981</span>
          </div>
          <div className="text-3xl font-mono font-semibold tabular-nums text-[#F3F4F6]">
            {sameHour ? `${(sameHour.R2 * 100).toFixed(2)}%` : "88.13%"}{" "}
            <span className="text-sm font-normal text-[#9CA3AF]">Test R²</span>
          </div>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            4-model VotingRegressor (HistGradientBoosting + ExtraTrees + RandomForest + MLP) trained on log1p(y) with zero Global_intensity leakage.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono tabular-nums text-[#D1D5DB]">
            <span>RMSE: {sameHour ? sameHour.RMSE.toFixed(4) : "0.2454"} kW</span>
            <span>MAE: {sameHour ? sameHour.MAE.toFixed(4) : "0.1522"} kW</span>
            <span>Adj R²: {sameHour ? sameHour.Adjusted_R2.toFixed(4) : "0.8806"}</span>
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-amber-400 font-semibold">TRACK B · 1-HOUR-AHEAD FORECAST</span>
            <span className="text-[#9CA3AF]">23 features · n = 4,558</span>
          </div>
          <div className="text-3xl font-mono font-semibold tabular-nums text-[#F3F4F6]">
            {testMetrics[0] ? `${(testMetrics[0].R2 * 100).toFixed(2)}%` : "60.87%"}{" "}
            <span className="text-sm font-normal text-[#9CA3AF]">Test R²</span>
          </div>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            HistGradientBoostingRegressor forecasting t+1h strictly from past lags, rolling means, voltage, and sub-meter sums ending at hour t.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono tabular-nums text-[#D1D5DB]">
            <span>RMSE: {testMetrics[0] ? testMetrics[0].RMSE.toFixed(4) : "0.4441"} kW</span>
            <span>MAE: {testMetrics[0] ? testMetrics[0].MAE.toFixed(4) : "0.3058"} kW</span>
            <span>Adj R²: {testMetrics[0] ? testMetrics[0].Adjusted_R2.toFixed(4) : "0.6067"}</span>
          </div>
        </div>
      </section>

      {/* Interactive Three.js 3D Model Landscape */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.015em]">3D Model Comparison Stage</h2>
            <p className="text-xs text-[#9CA3AF] max-w-[65ch]">
              Switch between R², RMSE, and MAE tabs in the 3D viewport · drag to tilt or click any tower to inspect test metrics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7">
            <ModelCompare3D items={items3D} selectedIndex={selected3D} onSelect={setSelected3D} />
          </div>

          <div className="lg:col-span-5 p-5 rounded-xl border border-[#1E2530] bg-[#12161C] flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-xs font-mono text-[#9CA3AF]">SELECT MODEL TO INSPECT</div>
              <div className="flex flex-wrap gap-1.5">
                {compareList.map((m, i) => (
                  <button
                    key={m.label}
                    onClick={() => setSelected3D(i)}
                    className={`px-2.5 py-1.5 rounded text-xs font-mono transition-colors ${
                      selected3D === i
                        ? "bg-amber-500 text-black font-semibold"
                        : "bg-[#0B0D10] text-[#9CA3AF] border border-[#1E2530] hover:text-[#F3F4F6]"
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {activeModel && (
              <div className="space-y-3 border-t border-[#1E2530] pt-4">
                <div>
                  <div className="text-xs font-mono text-amber-400">{activeModel.track}</div>
                  <div className="text-sm font-semibold mt-0.5">{activeModel.label}</div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs font-mono tabular-nums pt-1">
                  <div>
                    <span className="text-[#9CA3AF] block">R²</span>
                    <span className="text-base font-semibold text-emerald-400">{activeModel.R2.toFixed(6)}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block">Adjusted R²</span>
                    <span className="text-base font-semibold">{activeModel.Adjusted_R2.toFixed(6)}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block">RMSE</span>
                    <span className="text-base font-semibold text-amber-400">{activeModel.RMSE.toFixed(6)} kW</span>
                  </div>
                  <div>
                    <span className="text-[#9CA3AF] block">MAE</span>
                    <span className="text-base font-semibold text-cyan-400">{activeModel.MAE.toFixed(6)} kW</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Feature Group Progression F1 -> F4 */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.015em]">Feature Group Progression (Validation Set)</h2>
          <p className="text-xs text-[#9CA3AF]">
            Adding rolling stats, calendar cycles, and voltage/sub-meters improved validation Adjusted R² at every step.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {progression.map((step) => {
            const adj = step.best?.Adjusted_R2 ?? 0;
            const rmse = step.best?.RMSE ?? 0;
            return (
              <div key={step.key} className="p-4 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-amber-400 font-semibold">{step.label}</span>
                  <span className="text-[#9CA3AF]">{step.feats} feats</span>
                </div>
                <div className="text-xl font-mono font-semibold tabular-nums">
                  {adj ? adj.toFixed(4) : "—"} <span className="text-xs font-normal text-[#9CA3AF]">Adj R²</span>
                </div>
                <div className="h-1.5 rounded bg-[#0B0D10] overflow-hidden">
                  <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, adj * 100)}%` }} />
                </div>
                <div className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                  Best Val RMSE: {rmse ? `${rmse.toFixed(4)} kW` : "—"}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured 6-Plot Showcase */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-[-0.015em]">6 Required Visualizations</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 p-4 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">{currentPlot.title}</h3>
                <p className="text-xs font-mono text-[#9CA3AF]">{currentPlot.axis}</p>
              </div>
              <button
                onClick={() => setZoomOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#2B3444] text-xs hover:bg-[#1A2029]"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Zoom
              </button>
            </div>

            <div className="rounded-lg border border-[#1E2530] bg-[#0B0D10] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentPlot.src}
                alt={currentPlot.title}
                onClick={() => setZoomOpen(true)}
                className="w-full rounded cursor-zoom-in"
              />
            </div>

            <p className="text-xs text-[#D1D5DB]">{currentPlot.caption}</p>
          </div>

          <div className="lg:col-span-4 space-y-2">
            {PLOTS.map((p, idx) => (
              <button
                key={p.src}
                onClick={() => setActivePlot(idx)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  activePlot === idx
                    ? "border-amber-500/60 bg-[#1A2029]"
                    : "border-[#1E2530] bg-[#12161C] hover:border-[#2B3444]"
                }`}
              >
                <div className={`text-xs font-semibold ${activePlot === idx ? "text-amber-400" : "text-[#F3F4F6]"}`}>
                  {p.title}
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1 line-clamp-2">{p.caption}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Collapsible Raw Tables */}
      <section className="border-t border-[#1E2530] pt-6 space-y-4">
        <button
          onClick={() => setShowRawTables((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2B3444] bg-[#12161C] text-xs font-mono hover:bg-[#1A2029]"
        >
          {showRawTables ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showRawTables ? "Hide Raw Test & Validation Tables" : `Inspect Raw Tables (5 Test + ${valRuns.length} Validation Runs)`}
        </button>

        {showRawTables && (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-[#1E2530] bg-[#12161C]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
                  <tr>
                    <th className="p-3">Test Model (1h-Ahead, n=4,558)</th>
                    <th className="p-3">MAE</th>
                    <th className="p-3">MSE</th>
                    <th className="p-3">RMSE</th>
                    <th className="p-3">R²</th>
                    <th className="p-3">Adj R²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2530]">
                  {testMetrics.map((m) => (
                    <tr key={m.model}>
                      <td className="p-3 font-sans font-medium">{m.model}</td>
                      <td className="p-3">{m.MAE.toFixed(6)}</td>
                      <td className="p-3">{m.MSE.toFixed(6)}</td>
                      <td className="p-3 text-amber-400">{m.RMSE.toFixed(6)}</td>
                      <td className="p-3">{m.R2.toFixed(6)}</td>
                      <td className="p-3">{m.Adjusted_R2.toFixed(6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#9CA3AF]">Top 20 of {valRuns.length} Validation Runs</span>
                <select
                  value={fgFilter}
                  onChange={(e) => setFgFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-[#2B3444] bg-[#12161C] text-xs font-mono"
                  aria-label="Filter validation runs"
                >
                  <option value="ALL">All Feature Groups</option>
                  <option value="F4_all_23_features">F4 (23 features)</option>
                  <option value="F3_lags_rolling_calendar">F3 (18 features)</option>
                  <option value="F2_lags_rolling">F2 (8 features)</option>
                  <option value="F1_lags_only">F1 (5 features)</option>
                </select>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#1E2530] bg-[#12161C]">
                <table className="w-full text-left text-xs font-mono tabular-nums">
                  <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
                    <tr>
                      <th className="p-3">Family</th>
                      <th className="p-3">Feature Group</th>
                      <th className="p-3">Params</th>
                      <th className="p-3">Val RMSE</th>
                      <th className="p-3">Val R²</th>
                      <th className="p-3">Val Adj R²</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2530]">
                    {filteredVal.map((r, idx) => (
                      <tr key={`${r.model_family}-${r.feature_group}-${r.params}-${idx}`}>
                        <td className="p-3 font-sans font-medium">{r.model_family}</td>
                        <td className="p-3 text-[#9CA3AF]">{r.feature_group}</td>
                        <td className="p-3 text-[#9CA3AF]">{r.params}</td>
                        <td className="p-3">{r.RMSE.toFixed(4)}</td>
                        <td className="p-3">{r.R2.toFixed(4)}</td>
                        <td className="p-3">{r.Adjusted_R2.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={currentPlot.title}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="max-w-5xl w-full rounded-xl border border-[#2B3444] bg-[#12161C] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">{currentPlot.title}</h3>
                <p className="text-xs font-mono text-[#9CA3AF]">{currentPlot.axis}</p>
              </div>
              <button onClick={() => setZoomOpen(false)} className="p-1.5 rounded hover:bg-[#1E2530]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={currentPlot.src} alt={currentPlot.title} className="w-full rounded bg-white" />
            <p className="text-xs text-[#D1D5DB]">{currentPlot.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
