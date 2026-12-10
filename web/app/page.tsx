"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, Activity, ShieldCheck, Layers, Clock } from "lucide-react";

const HouseLoad3D = dynamic(
  () => import("@/components/HouseLoad3D").then((m) => m.HouseLoad3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[320px] sm:h-[360px] rounded-lg border border-[#1E2530] bg-[#0F1318] flex items-center justify-center text-xs font-mono text-[#6B7280]">
        Loading 3D Load Model...
      </div>
    ),
  }
);

interface HourProfile {
  hour: number;
  Global_active_power: number;
  Voltage: number;
  Global_reactive_power: number;
  Sub_metering_1: number;
  Sub_metering_2: number;
  Sub_metering_3: number;
}

interface SameHourSummary {
  R2: number;
  Adjusted_R2: number;
  RMSE: number;
  MAE: number;
  within_025kw_pct: number;
  within_050kw_pct: number;
  test_rows: number;
}

export default function HomePage() {
  const [profile, setProfile] = useState<HourProfile[]>([]);
  const [summary, setSummary] = useState<SameHourSummary | null>(null);
  const [hour, setHour] = useState<number>(19);

  useEffect(() => {
    fetch("/data/hourly_profile_24h.json")
      .then((r) => r.json())
      .then((d: HourProfile[]) => setProfile(d))
      .catch(() => {});
    fetch("/data/same_hour_summary.json")
      .then((r) => r.json())
      .then((d: SameHourSummary) => setSummary(d))
      .catch(() => {});
  }, []);

  const current = profile.find((p) => p.hour === hour) ?? {
    hour,
    Global_active_power: 1.09,
    Voltage: 240.8,
    Global_reactive_power: 0.12,
    Sub_metering_1: 65,
    Sub_metering_2: 75,
    Sub_metering_3: 380,
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded border border-[#1E2530] bg-[#12161C] text-xs font-mono text-amber-400">
            <span>UCI DATASET ID 235</span>
            <span className="text-[#4B5563]">·</span>
            <span>GROUP G.N-9</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
            Household Electricity Consumption Prediction
          </h1>

          <p className="text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
            Leakage-free machine learning on <span className="text-[#F3F4F6] font-mono">2,075,259</span> 1-minute meter
            readings (2006–2010). Predicts <span className="text-[#F3F4F6] font-mono">Global_active_power</span> (kW)
            across two honest tracks: an <span className="text-emerald-400 font-medium">88.13% R² Any-Day/Time</span>{" "}
            ensemble and a <span className="text-amber-400 font-medium">60.87% R² 1-Hour-Ahead</span> forecaster.
          </p>

          {/* 4 Real KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-lg border border-[#1E2530] bg-[#12161C]">
              <div className="text-[11px] font-mono text-[#9CA3AF]">ANY-DAY R²</div>
              <div className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">
                {summary ? `${(summary.R2 * 100).toFixed(2)}%` : "88.13%"}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-[#1E2530] bg-[#12161C]">
              <div className="text-[11px] font-mono text-[#9CA3AF]">TEST RMSE</div>
              <div className="text-xl font-mono font-semibold tabular-nums">
                {summary ? `${summary.RMSE.toFixed(3)}` : "0.245"} <span className="text-xs text-[#9CA3AF]">kW</span>
              </div>
            </div>
            <div className="p-3 rounded-lg border border-[#1E2530] bg-[#12161C]">
              <div className="text-[11px] font-mono text-[#9CA3AF]">WITHIN ±0.25 kW</div>
              <div className="text-xl font-mono font-semibold text-amber-400 tabular-nums">
                {summary ? `${summary.within_025kw_pct.toFixed(1)}%` : "81.8%"}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-[#1E2530] bg-[#12161C]">
              <div className="text-[11px] font-mono text-[#9CA3AF]">WITHIN ±0.50 kW</div>
              <div className="text-xl font-mono font-semibold tabular-nums">
                {summary ? `${summary.within_050kw_pct.toFixed(1)}%` : "93.9%"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/predict"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-amber-500 text-black text-sm font-medium hover:bg-amber-400 transition-colors"
            >
              Run Live Prediction <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/models"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#2B3444] bg-[#12161C] text-sm font-medium hover:bg-[#1A2029] transition-colors"
            >
              Benchmarks & 6 Plots
            </Link>
          </div>
        </div>

        {/* 3D Interactive House Load Hero */}
        <div className="lg:col-span-6 space-y-3">
          <HouseLoad3D
            sub1={current.Sub_metering_1}
            sub2={current.Sub_metering_2}
            sub3={current.Sub_metering_3}
            activePower={current.Global_active_power}
          />

          <div className="p-3.5 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#9CA3AF]">24H TRAINING PROFILE · DRAG 3D HOUSE OR SCRUB HOUR</span>
              <span className="text-amber-400 font-semibold tabular-nums">
                {String(hour).padStart(2, "0")}:00
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
              aria-label="Hour of day"
            />
            <div className="grid grid-cols-4 gap-2 text-[11px] font-mono tabular-nums pt-1">
              <div>
                <span className="text-[#6B7280] block">Active</span>
                <span className="text-[#F3F4F6]">{current.Global_active_power.toFixed(2)} kW</span>
              </div>
              <div>
                <span className="text-amber-400 block">Kitchen (S1)</span>
                <span>{current.Sub_metering_1.toFixed(0)} Wh</span>
              </div>
              <div>
                <span className="text-cyan-400 block">Laundry (S2)</span>
                <span>{current.Sub_metering_2.toFixed(0)} Wh</span>
              </div>
              <div>
                <span className="text-emerald-400 block">Heater/AC (S3)</span>
                <span>{current.Sub_metering_3.toFixed(0)} Wh</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Key Project Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/data" className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] hover:border-[#2B3444] transition-colors space-y-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-semibold">1. Chronological Split</h2>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            Split 70% Train / 15% Val / 15% Test on the raw timeline before any cleaning or scaling. Zero future leakage.
          </p>
        </Link>

        <Link href="/data" className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] hover:border-[#2B3444] transition-colors space-y-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold">2. Leakage Proof</h2>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            Drops same-timestamp Global_intensity (which leaks P ≈ V × I / 1000 for fake 0.9991 R²).
          </p>
        </Link>

        <Link href="/models" className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] hover:border-[#2B3444] transition-colors space-y-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold">3. Dual-Track Models</h2>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            30-feature Any-Day/Time Ensemble (88.13% R²) + 23-feature 1h-Ahead HistGradientBoosting (60.87% R²).
          </p>
        </Link>

        <Link href="/viva" className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] hover:border-[#2B3444] transition-colors space-y-2">
          <Activity className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-semibold">4. Viva & Checklist</h2>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            All 5 required metrics (including Adjusted R²), 6 plots, honest limitations, and plain-English answers.
          </p>
        </Link>
      </section>
    </div>
  );
}
