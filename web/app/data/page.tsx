"use client";

import { useEffect, useState } from "react";

interface SplitRow {
  split: string;
  raw_rows: number;
  raw_start: string;
  raw_end: string;
  dropped_missing_mins: number;
  valid_hourly_rows: number;
  incomplete_or_outage_hours: number;
  final_1h_ahead_rows: number;
  same_hour_rows: number;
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
  const [leakage, setLeakage] = useState<LeakageRow[]>([]);

  useEffect(() => {
    fetch("/data/splits.json").then((r) => r.json()).then(setSplits).catch(() => {});
    fetch("/data/leakage.json").then((r) => r.json()).then(setLeakage).catch(() => {});
  }, []);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dataset, Splits & Leakage Proof</h1>
        <p className="text-sm text-[#9CA3AF]">
          UCI Dataset ID 235: 2,075,259 1-minute readings (2006-12-16 to 2010-11-26), 25,979 missing (&apos;?&apos;) rows (1.25%), and 71 outage blocks up to 120.4 hours.
        </p>
      </div>

      {/* Chronological Split Table */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Chronological Split (70% / 15% / 15%) & Resampling</h2>
        <p className="text-xs text-[#9CA3AF]">
          Split on the raw 1-minute timeline before any cleaning or feature engineering. Hourly resampling requires ≥ 30 valid minutes per hour on a contiguous grid.
        </p>
        <div className="overflow-x-auto rounded-lg border border-[#1E2530] bg-[#12161C]">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead className="border-b border-[#1E2530] text-[#9CA3AF] bg-[#0F1318]">
              <tr>
                <th className="p-3">Split</th>
                <th className="p-3">Raw Mins</th>
                <th className="p-3">Date Range</th>
                <th className="p-3">Dropped &apos;?&apos;</th>
                <th className="p-3">Valid Hours</th>
                <th className="p-3">1h-Ahead Rows</th>
                <th className="p-3">Same-Hour Rows</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2530]">
              {splits.map((s) => (
                <tr key={s.split}>
                  <td className="p-3 font-semibold uppercase text-amber-400">{s.split}</td>
                  <td className="p-3">{s.raw_rows.toLocaleString()}</td>
                  <td className="p-3 text-[#9CA3AF]">
                    {s.raw_start.slice(0, 10)} → {s.raw_end.slice(0, 10)}
                  </td>
                  <td className="p-3">{s.dropped_missing_mins.toLocaleString()}</td>
                  <td className="p-3">{s.valid_hourly_rows.toLocaleString()}</td>
                  <td className="p-3">{s.final_1h_ahead_rows.toLocaleString()}</td>
                  <td className="p-3">{s.same_hour_rows.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Leakage Proof */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">Data Leakage Proof (Global_intensity)</h2>
          <p className="text-xs text-[#9CA3AF]">
            Because P ≈ V × I / 1000, including same-timestamp Global_intensity lets any linear model reconstruct Global_active_power with 0.9991 R². Dropping it proves genuine learning.
          </p>
        </div>

        <div className="space-y-3">
          {leakage.map((row) => {
            const isLeaky = row.experiment.includes("LEAKY");
            const isUpgraded = row.experiment.includes("Upgraded");
            const pct = Math.max(0, Math.min(100, row.R2 * 100));
            return (
              <div key={row.experiment} className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium">
                    {row.experiment}
                    {isLeaky && <span className="ml-2 px-1.5 py-0.5 rounded bg-red-500/20 text-red-400 font-mono text-[10px]">LEAKY</span>}
                    {isUpgraded && <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[10px]">HONEST WINNER</span>}
                  </span>
                  <span className="font-mono tabular-nums text-[#9CA3AF]">
                    R² = <strong className="text-[#F3F4F6]">{row.R2.toFixed(4)}</strong> · Adj R² = {row.Adjusted_R2.toFixed(4)} · RMSE = {row.RMSE.toFixed(4)} kW
                  </span>
                </div>
                <div className="h-2 rounded bg-[#0B0D10] overflow-hidden">
                  <div
                    className={`h-full ${isLeaky ? "bg-red-500/70" : isUpgraded ? "bg-emerald-500" : "bg-amber-500"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
