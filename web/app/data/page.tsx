"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from "lucide-react";

interface SplitRow {
  split: string;
  raw_rows: number;
  raw_start: string;
  raw_end: string;
  dropped_missing_mins: number;
  valid_mins: number;
  hourly_grid_rows: number;
  valid_hourly_rows: number;
  incomplete_or_outage_hours: number;
  final_1h_ahead_rows: number;
  same_hour_rows: number;
}

interface RawAuditRow {
  column: string;
  min: number;
  median: number;
  mean: number;
  max: number;
  std: number;
  missing_count: number;
  missing_pct: number;
  pearson_corr_with_Global_active_power: number;
}

interface LeakageRow {
  experiment: string;
  n_features: number;
  test_rows: number;
  MAE: number;
  MSE: number;
  RMSE: number;
  R2: number;
  Adjusted_R2: number;
}

export default function DataPage() {
  const [splits, setSplits] = useState<SplitRow[]>([]);
  const [audit, setAudit] = useState<RawAuditRow[]>([]);
  const [leakage, setLeakage] = useState<LeakageRow[]>([]);
  const [selectedSplit, setSelectedSplit] = useState<string>("train");
  const [showRaw, setShowRaw] = useState(false);

  // Interactive Leakage Formula Simulator (min/max from raw_audit.json)
  const [simVoltage, setSimVoltage] = useState(240.8);
  const [simCurrent, setSimCurrent] = useState(4.6);

  useEffect(() => {
    fetch("/data/splits.json").then((r) => r.json()).then(setSplits).catch(() => {});
    fetch("/data/raw_audit.json").then((r) => r.json()).then(setAudit).catch(() => {});
    fetch("/data/leakage.json").then((r) => r.json()).then(setLeakage).catch(() => {});
  }, []);

  const activeSplit = splits.find((s) => s.split === selectedSplit) ?? splits[0];
  const simPowerKw = (simVoltage * simCurrent) / 1000.0;

  return (
    <div className="space-y-12">
      <header className="space-y-2 border-b border-[#1E2530] pb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
          Dataset, Chronological Split & Leakage Proof
        </h1>
        <p className="text-sm text-[#9CA3AF] max-w-[70ch]">
          UCI Dataset ID 235 holds <span className="font-mono text-[#F3F4F6] tabular-nums">2,075,259</span> 1-minute readings (2006-12-16 to 2010-11-26),{" "}
          <span className="font-mono text-[#F3F4F6] tabular-nums">25,979</span> missing (&apos;?&apos;) rows (1.25%), and{" "}
          <span className="font-mono text-[#F3F4F6] tabular-nums">71</span> meter outage blocks up to 120.4 hours.
        </p>
      </header>

      {/* Interactive Chronological Timeline */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.015em]">Chronological Split Timeline (Click a Segment)</h2>
          <p className="text-xs text-[#9CA3AF]">
            Split strictly on the raw timeline before any missing-value drop, hourly resampling (≥ 30 valid mins/hour), or scaling.
          </p>
        </div>

        {/* Proportional 70 / 15 / 15 Bar */}
        <div className="p-4 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-4">
          <div className="flex h-11 rounded-lg overflow-hidden border border-[#2B3444] font-mono text-xs">
            <button
              onClick={() => setSelectedSplit("train")}
              className={`w-[70%] flex items-center justify-between px-3 transition-opacity ${
                selectedSplit === "train" ? "bg-amber-500 text-black font-semibold" : "bg-amber-500/25 text-amber-200 hover:bg-amber-500/40"
              }`}
            >
              <span>TRAIN · 70%</span>
              <span className="hidden sm:inline tabular-nums">
                {splits.find((s) => s.split === "train")
                  ? `${splits.find((s) => s.split === "train")!.raw_rows.toLocaleString()} mins`
                  : "—"}
              </span>
            </button>
            <button
              onClick={() => setSelectedSplit("val")}
              className={`w-[15%] flex items-center justify-center px-2 border-l border-[#0B0D10] transition-opacity ${
                selectedSplit === "val" ? "bg-cyan-400 text-black font-semibold" : "bg-cyan-500/25 text-cyan-200 hover:bg-cyan-500/40"
              }`}
            >
              <span>VAL · 15%</span>
            </button>
            <button
              onClick={() => setSelectedSplit("test")}
              className={`w-[15%] flex items-center justify-center px-2 border-l border-[#0B0D10] transition-opacity ${
                selectedSplit === "test" ? "bg-emerald-400 text-black font-semibold" : "bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/40"
              }`}
            >
              <span>TEST · 15%</span>
            </button>
          </div>

          {activeSplit && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs font-mono tabular-nums">
              <div className="p-3 rounded-lg bg-[#0B0D10] border border-[#1E2530]">
                <span className="text-[#9CA3AF] block">Window ({activeSplit.split.toUpperCase()})</span>
                <span className="text-[#F3F4F6] text-[11px] mt-0.5 block">
                  {activeSplit.raw_start.slice(0, 10)} → {activeSplit.raw_end.slice(0, 10)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#0B0D10] border border-[#1E2530]">
                <span className="text-[#9CA3AF] block">Dropped &apos;?&apos; Mins</span>
                <span className="text-base font-semibold text-amber-400">
                  {activeSplit.dropped_missing_mins.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#0B0D10] border border-[#1E2530]">
                <span className="text-[#9CA3AF] block">Outage / &lt;30m Hours</span>
                <span className="text-base font-semibold">
                  {activeSplit.incomplete_or_outage_hours.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#0B0D10] border border-[#1E2530]">
                <span className="text-[#9CA3AF] block">Usable Hours (1h / Same)</span>
                <span className="text-base font-semibold text-emerald-400">
                  {activeSplit.final_1h_ahead_rows.toLocaleString()} / {activeSplit.same_hour_rows.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Leakage Formula Simulator + Comparison */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.015em]">Why Global_intensity Is Data Leakage</h2>
          <p className="text-xs text-[#9CA3AF] max-w-[70ch]">
            Active power follows Ohm&apos;s / AC power law (P ≈ V × I / 1000). With raw Pearson correlation r = 0.9989, keeping same-timestamp Global_intensity lets any linear model reconstruct the target at 0.9991 R² without learning household behavior.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live Physical Formula Simulator */}
          <div className="lg:col-span-5 p-5 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono text-red-400">
              <ShieldAlert className="w-4 h-4" />
              <span>PHYSICAL FORMULA SIMULATOR</span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Voltage (V)</span>
                  <span className="tabular-nums">{simVoltage.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={223.2}
                  max={254.1}
                  step={0.1}
                  value={simVoltage}
                  onChange={(e) => setSimVoltage(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#9CA3AF]">Global_intensity (I)</span>
                  <span className="tabular-nums">{simCurrent.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={48.4}
                  step={0.2}
                  value={simCurrent}
                  onChange={(e) => setSimCurrent(Number(e.target.value))}
                  className="w-full accent-red-400 cursor-pointer"
                />
              </label>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0B0D10] border border-[#1E2530] space-y-1">
              <div className="text-[11px] font-mono text-[#9CA3AF]">P ≈ (V × I) / 1000</div>
              <div className="text-2xl font-mono font-semibold text-red-400 tabular-nums">
                {simPowerKw.toFixed(3)} kW
              </div>
              <p className="text-[11px] text-[#9CA3AF]">
                This arithmetic identity is why LinearRegression scores R² = 0.999113 when Global_intensity is included.
              </p>
            </div>
          </div>

          {/* Honest vs Leaky Visual Bars */}
          <div className="lg:col-span-7 p-5 rounded-xl border border-[#1E2530] bg-[#12161C] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>TEST-SET R² COMPARISON (HONEST VS LEAKY)</span>
            </div>

            <div className="space-y-3 pt-1">
              {leakage.map((row) => {
                const isLeaky = row.experiment.includes("LEAKY");
                const isUpgraded = row.experiment.includes("Upgraded");
                return (
                  <div key={row.experiment} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#F3F4F6]">{row.experiment}</span>
                      <span className="font-mono tabular-nums text-[#9CA3AF]">
                        R² = <strong className="text-[#F3F4F6]">{row.R2.toFixed(4)}</strong> · RMSE {row.RMSE.toFixed(4)} kW
                      </span>
                    </div>
                    <div className="h-2.5 rounded bg-[#0B0D10] overflow-hidden">
                      <div
                        className={`h-full ${isLeaky ? "bg-red-500/75" : isUpgraded ? "bg-emerald-500" : "bg-amber-500"}`}
                        style={{ width: `${Math.max(0, Math.min(100, row.R2 * 100))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Raw Audit & Split Tables */}
      <section className="border-t border-[#1E2530] pt-6 space-y-4">
        <button
          onClick={() => setShowRaw((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2B3444] bg-[#12161C] text-xs font-mono hover:bg-[#1A2029]"
        >
          {showRaw ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showRaw ? "Hide Raw Audit & Split Tables" : "Inspect Raw Column Audit (7 Cols) & Split Summary"}
        </button>

        {showRaw && (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-[#1E2530] bg-[#12161C]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
                  <tr>
                    <th className="p-3">Column</th>
                    <th className="p-3">Min</th>
                    <th className="p-3">Median</th>
                    <th className="p-3">Mean</th>
                    <th className="p-3">Max</th>
                    <th className="p-3">Missing (%)</th>
                    <th className="p-3">Pearson r</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2530]">
                  {audit.map((c) => (
                    <tr key={c.column}>
                      <td className="p-3 font-semibold text-[#F3F4F6]">{c.column}</td>
                      <td className="p-3">{c.min.toFixed(3)}</td>
                      <td className="p-3">{c.median.toFixed(3)}</td>
                      <td className="p-3">{c.mean.toFixed(3)}</td>
                      <td className="p-3">{c.max.toFixed(3)}</td>
                      <td className="p-3">{c.missing_pct.toFixed(2)}%</td>
                      <td className={`p-3 ${c.column === "Global_intensity" ? "text-red-400 font-semibold" : ""}`}>
                        {c.pearson_corr_with_Global_active_power.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#1E2530] bg-[#12161C]">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
                  <tr>
                    <th className="p-3">Split</th>
                    <th className="p-3">Raw Mins</th>
                    <th className="p-3">Dropped &apos;?&apos;</th>
                    <th className="p-3">Valid Hours</th>
                    <th className="p-3">1h-Ahead Rows</th>
                    <th className="p-3">Same-Hour Rows</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2530]">
                  {splits.map((s) => (
                    <tr key={s.split}>
                      <td className="p-3 uppercase font-semibold text-amber-400">{s.split}</td>
                      <td className="p-3">{s.raw_rows.toLocaleString()}</td>
                      <td className="p-3">{s.dropped_missing_mins.toLocaleString()}</td>
                      <td className="p-3">{s.valid_hourly_rows.toLocaleString()}</td>
                      <td className="p-3">{s.final_1h_ahead_rows.toLocaleString()}</td>
                      <td className="p-3">{s.same_hour_rows.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
