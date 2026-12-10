"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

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

const PLOTS = [
  {
    src: "/figures/01_consumption_over_time.png",
    title: "1. Consumption Over Time (Daily Mean, Training Split)",
    caption: "Shows seasonal winter peaks and multi-day meter outage gaps across the training timeline.",
  },
  {
    src: "/figures/02_hourly_monthly_profile.png",
    title: "2. Hourly & Monthly Consumption Profile",
    caption: "Reveals morning/evening household peaks and higher winter heating demand vs summer months.",
  },
  {
    src: "/figures/03_actual_vs_predicted.png",
    title: "3. Actual vs. Predicted Scatter (Held-Out Test)",
    caption: "Compares 1h-ahead HistGradientBoosting predictions against actual kW around the ideal y = x line.",
  },
  {
    src: "/figures/04_correlation_heatmap.png",
    title: "4. Feature Correlation Heatmap (Training Split)",
    caption: "Highlights strong lag autocorrelation and the near-1.0 physical link with Global_intensity.",
  },
  {
    src: "/figures/05_residual_distribution.png",
    title: "5. Residual Distribution (Actual − Predicted)",
    caption: "Residuals center near zero (-0.024 kW mean) with right-skewed tail on sudden appliance spikes.",
  },
  {
    src: "/figures/06_model_comparison_bar.png",
    title: "6. Model Comparison Bar Chart (Test Set)",
    caption: "Shows HistGradientBoosting outperforming RandomForest, DecisionTree, Ridge, and LinearRegression.",
  },
];

export default function ModelsPage() {
  const [testMetrics, setTestMetrics] = useState<TestMetric[]>([]);
  const [valRuns, setValRuns] = useState<ValRun[]>([]);
  const [fgFilter, setFgFilter] = useState<string>("ALL");
  const [zoomPlot, setZoomPlot] = useState<(typeof PLOTS)[number] | null>(null);

  useEffect(() => {
    fetch("/data/test_metrics.json").then((r) => r.json()).then(setTestMetrics).catch(() => {});
    fetch("/data/val_benchmark.json").then((r) => r.json()).then(setValRuns).catch(() => {});
  }, []);

  const filteredVal = (fgFilter === "ALL" ? valRuns : valRuns.filter((r) => r.feature_group === fgFilter)).slice(0, 15);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Models, Benchmarks & 6 Required Plots</h1>
        <p className="text-sm text-[#9CA3AF]">
          All 5 required regression metrics (MAE, MSE, RMSE, R², Adjusted R²) across 120 validation runs and final held-out test evaluation.
        </p>
      </div>

      {/* Final Test Metrics */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Held-Out Test Metrics — 1h-Ahead Track (n = 4,558)</h2>
        <div className="overflow-x-auto rounded-lg border border-[#1E2530] bg-[#12161C]">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
              <tr>
                <th className="p-3">Model</th>
                <th className="p-3">MAE (kW)</th>
                <th className="p-3">MSE</th>
                <th className="p-3">RMSE (kW)</th>
                <th className="p-3">R²</th>
                <th className="p-3">Adjusted R²</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2530]">
              {testMetrics.map((m, i) => (
                <tr key={m.model} className={i === 0 ? "bg-amber-500/5" : ""}>
                  <td className="p-3 font-sans font-medium">{m.model}</td>
                  <td className="p-3">{m.MAE.toFixed(6)}</td>
                  <td className="p-3">{m.MSE.toFixed(6)}</td>
                  <td className="p-3 font-semibold text-amber-400">{m.RMSE.toFixed(6)}</td>
                  <td className="p-3">{m.R2.toFixed(6)}</td>
                  <td className="p-3">{m.Adjusted_R2.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Validation Benchmark */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Validation Benchmark (Top 15 of {valRuns.length} Runs)</h2>
          <select
            value={fgFilter}
            onChange={(e) => setFgFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-[#2B3444] bg-[#12161C] text-xs font-mono"
            aria-label="Filter by feature group"
          >
            <option value="ALL">All Feature Groups</option>
            <option value="F4_all_23_features">F4 (23 features)</option>
            <option value="F3_lags_rolling_calendar">F3 (18 features)</option>
            <option value="F2_lags_rolling">F2 (8 features)</option>
            <option value="F1_lags_only">F1 (5 features)</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1E2530] bg-[#12161C]">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
              <tr>
                <th className="p-3">Family</th>
                <th className="p-3">Group</th>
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
      </section>

      {/* 6 Required Plots */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">6 Required Visualizations (Click to Zoom)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLOTS.map((p) => (
            <button
              key={p.src}
              onClick={() => setZoomPlot(p)}
              className="text-left p-4 rounded-lg border border-[#1E2530] bg-[#12161C] hover:border-[#2B3444] transition-colors space-y-2.5"
            >
              <div className="text-xs font-semibold">{p.title}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.title} className="w-full rounded border border-[#1E2530] bg-white" />
              <p className="text-xs text-[#9CA3AF]">{p.caption}</p>
            </button>
          ))}
        </div>
      </section>

      {zoomPlot && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomPlot(null)}
        >
          <div
            className="max-w-4xl w-full rounded-lg border border-[#2B3444] bg-[#12161C] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{zoomPlot.title}</h3>
              <button onClick={() => setZoomPlot(null)} className="p-1 rounded hover:bg-[#1E2530]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomPlot.src} alt={zoomPlot.title} className="w-full rounded bg-white" />
            <p className="text-xs text-[#9CA3AF]">{zoomPlot.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
