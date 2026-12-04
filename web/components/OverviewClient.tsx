"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type {
  FeatureInfo,
  LeakageData,
  MetaData,
  OutagesData,
  SplitRow,
  TestMetric,
} from "@/lib/data/schemas";
import { StoryReveal } from "./StoryReveal";
import { TechPopover } from "./TechPopover";

export interface TypicalDayProfile {
  weekday: number[];
  weekend: number[];
  testHours: number;
}

interface OverviewClientProps {
  meta: MetaData;
  outages: OutagesData;
  splits: SplitRow[];
  leakage: LeakageData;
  metrics: TestMetric[];
  features: FeatureInfo[];
  typicalDay: TypicalDayProfile;
  sameHourR2: number;
  sameHourRmse: number;
}

function describeModelPlain(modelName: string): string {
  const lower = modelName.toLowerCase();
  if (lower.includes("histgradient")) {
    return "Builds trees one after another, each fixing the previous tree's mistakes. Captures peak hours and sudden appliance spikes best.";
  }
  if (lower.includes("randomforest")) {
    return "Averages 100 independent decision trees. Very steady and close behind, though slightly softer on sharp evening peaks.";
  }
  if (lower.includes("decisiontree")) {
    return "A single rule-based tree pruned to avoid memorization. Easy to read, but one tree misses smoother daily curves.";
  }
  if (lower.includes("ridge")) {
    return "Draws a straight weighted line with a penalty against extreme weights. Clean baseline, but electricity use is non-linear.";
  }
  return "Draws an unpenalized straight weighted line across all 23 inputs. Fast baseline, but cannot bend for evening rush hours.";
}

export function OverviewClient({
  meta,
  outages,
  splits,
  leakage,
  metrics,
  features,
  typicalDay,
  sameHourR2,
  sameHourRmse,
}: OverviewClientProps) {
  const [aggregationView, setAggregationView] = useState<"hourly" | "minute">("hourly");
  const [splitMode, setSplitMode] = useState<"chronological" | "random">("chronological");
  const [leakStep, setLeakStep] = useState<0 | 1 | 2>(2);
  const [dayMode, setDayMode] = useState<"weekday" | "weekend">("weekday");
  const [hoverHour, setHoverHour] = useState<number | null>(null);

  const trainSplit = splits.find((s) => s.split === "train");
  const valSplit = splits.find((s) => s.split === "val");
  const testSplit = splits.find((s) => s.split === "test");

  const totalValidHours = useMemo(
    () => splits.reduce((acc, s) => acc + s.valid_hourly_rows, 0),
    [splits]
  );
  const totalGridHours = useMemo(
    () => splits.reduce((acc, s) => acc + s.hourly_grid_rows, 0),
    [splits]
  );
  const totalOutageOrIncompleteHours = useMemo(
    () => splits.reduce((acc, s) => acc + s.incomplete_or_outage_hours, 0),
    [splits]
  );
  const totalFinalRows = useMemo(
    () => splits.reduce((acc, s) => acc + s.final_1h_ahead_rows, 0),
    [splits]
  );

  const leakSteps = useMemo(() => {
    const withCurrent =
      leakage.experiments.find((e) => e.experiment.includes("LEAKY - Linear")) ??
      leakage.experiments[0];
    const withoutCurrent =
      leakage.experiments.find((e) => e.experiment.includes("WITHOUT")) ??
      leakage.experiments[2] ??
      leakage.experiments[0];
    const honest1h =
      leakage.experiments.find((e) => e.experiment.includes("1h-Ahead")) ??
      leakage.experiments[leakage.experiments.length - 1];

    return [
      {
        label: "1. With Same-Hour Current",
        badge: "LEAKY CHEAT",
        tone: "var(--accent)",
        exp: withCurrent,
        explain:
          "Uses electric current from the same hour it tries to predict (P ≈ V × I / 1000). Looks 99.9% accurate only because it already knows the answer.",
      },
      {
        label: "2. Current Removed",
        badge: "SAME-HOUR ONLY",
        tone: "var(--accent-cool)",
        exp: withoutCurrent,
        explain:
          "Strips electric current, but still uses same-hour sub-meters and voltage. Useful for estimating missing current, not predicting the future.",
      },
      {
        label: "3. True 1h-Ahead Forecast",
        badge: "HONEST GOAL",
        tone: "var(--accent-ok)",
        exp: honest1h,
        explain:
          "Only uses readings from at least 1 hour earlier (plus calendar time). Harder, honest, and genuinely useful in the real world.",
      },
    ];
  }, [leakage]);

  const sortedMetrics = useMemo(
    () => [...metrics].sort((a, b) => b.R2 - a.R2),
    [metrics]
  );

  const featureGroups = useMemo(() => {
    const map = new Map<string, FeatureInfo[]>();
    for (const f of features) {
      const list = map.get(f.group) ?? [];
      list.push(f);
      map.set(f.group, list);
    }
    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [features]);

  const activeLeak = leakSteps[leakStep];
  const validHourPct = totalGridHours > 0 ? (totalValidHours / totalGridHours) * 100 : 98;
  const outageHourPct = 100 - validHourPct;

  const activeCurve = dayMode === "weekday" ? typicalDay.weekday : typicalDay.weekend;
  const curveMax = Math.max(...typicalDay.weekday, ...typicalDay.weekend, 0.5) * 1.15;
  const peakCurveVal = Math.max(...activeCurve);
  const peakCurveHr = activeCurve.indexOf(peakCurveVal);
  const lowCurveVal = Math.min(...activeCurve);
  const lowCurveHr = activeCurve.indexOf(lowCurveVal);
  const inspectedHr = hoverHour ?? peakCurveHr;
  const inspectedVal = activeCurve[inspectedHr] ?? 0;

  const svgW = 420;
  const svgH = 165;
  const padX = 14;
  const padY = 14;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;
  const curvePts = activeCurve.map((v, i) => {
    const x = padX + (i / 23) * plotW;
    const y = padY + plotH - (v / curveMax) * plotH;
    return { x, y, v, h: i };
  });
  const linePath = curvePts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${(padX + plotW).toFixed(1)},${(padY + plotH).toFixed(1)} L${padX},${(padY + plotH).toFixed(1)} Z`;

  return (
    <div className="page-container page-enter">
      {/* Two-Column Visual Hero */}
      <section data-section="overview-hero" style={{ marginBottom: "clamp(2.2rem, 4.5vw, 3.5rem)" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: "var(--space-6)",
            alignItems: "center",
          }}
        >
          {/* Left: Title, Status Pills & CTAs */}
          <div>
            <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
              {meta.group} · UCI Dataset ID 235 · Household Electricity Forecasting
            </p>
            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "clamp(1.9rem, 4vw, 2.85rem)",
                lineHeight: 1.12,
                margin: "0.5rem 0 0.85rem 0",
              }}
            >
              How We Built an Honest Household Electricity Forecaster
            </h1>
            <p style={{ fontSize: "var(--text-base)", color: "var(--ink-muted)", maxWidth: "54ch", margin: 0, lineHeight: 1.6 }}>
              From {meta.raw_rows.toLocaleString("en-US")} noisy 1-minute readings and {outages.total_blocks} meter
              blackouts to a leak-free, live 1-hour-ahead predictor—built step by step with zero data leakage.
            </p>

            {/* 4-Step Pipeline Status Strip */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "var(--space-4)" }}>
              {[
                `✓ ${meta.raw_rows.toLocaleString("en-US")} Raw Readings`,
                `✓ ${outages.total_blocks} Outages Cleaned`,
                `✓ ${meta.winner_model} Trained`,
                `✓ Live FastAPI Ready`,
              ].map((pill) => (
                <span
                  key={pill}
                  className="mono-tabular"
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    padding: "0.26rem 0.58rem",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--accent-ok)",
                    backgroundColor: "color-mix(in srgb, var(--accent-ok) 10%, var(--bg-elevated))",
                    color: "var(--accent-ok)",
                  }}
                >
                  {pill}
                </span>
              ))}
            </div>

            {/* Primary CTAs */}
            <div style={{ marginTop: "var(--space-5)", display: "flex", gap: "var(--space-3)", flexWrap: "wrap", alignItems: "center" }}>
              <Link
                href="/forecast"
                className="btn-tactile"
                style={{
                  padding: "0.68rem 1.25rem",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "var(--accent)",
                  color: "#fff",
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "var(--text-sm)",
                }}
              >
                Try Live Forecast Studio →
              </Link>
              <Link
                href="/leakage"
                className="btn-tactile"
                style={{
                  padding: "0.68rem 1.1rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--ink)",
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "var(--text-sm)",
                }}
              >
                See Leakage Proof
              </Link>
              <Link
                href="/faqs"
                className="mono-tabular"
                style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "underline" }}
              >
                Priority Viva FAQs
              </Link>
            </div>
          </div>

          {/* Right: Interactive "Typical Day in This Home" Chart */}
          <div
            style={{
              padding: "var(--space-5)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                  Typical Day in This Home
                  <TechPopover label="spec" title="Real 24-Hour Test Profile">
                    <div>Computed server-side from {typicalDay.testHours.toLocaleString("en-US")} unseen test hours</div>
                    <div>Peak ({dayMode}): {String(peakCurveHr).padStart(2, "0")}:00 ({peakCurveVal.toFixed(3)} kW)</div>
                    <div>Low ({dayMode}): {String(lowCurveHr).padStart(2, "0")}:00 ({lowCurveVal.toFixed(3)} kW)</div>
                  </TechPopover>
                </div>
                <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)" }}>
                  {String(inspectedHr).padStart(2, "0")}:00 avg = {inspectedVal.toFixed(2)} kW
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.3rem" }}>
                {(["weekday", "weekend"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDayMode(m)}
                    className="mono-tabular"
                    style={{
                      padding: "0.26rem 0.6rem",
                      fontSize: "0.7rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: dayMode === m ? "var(--accent)" : "var(--bg)",
                      color: dayMode === m ? "#fff" : "var(--ink)",
                      cursor: "pointer",
                      fontWeight: 600,
                      textTransform: "capitalize",
                    }}
                  >
                    {m}s
                  </button>
                ))}
              </div>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              role="img"
              aria-label="Typical 24-hour household electricity load curve"
              style={{ width: "100%", height: "auto", display: "block" }}
            >
              <path d={areaPath} fill="var(--accent)" opacity="0.16" />
              <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
              {curvePts.map((pt) => {
                const active = pt.h === inspectedHr;
                return (
                  <g
                    key={pt.h}
                    onMouseEnter={() => setHoverHour(pt.h)}
                    onMouseLeave={() => setHoverHour(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle cx={pt.x} cy={pt.y} r={active ? 5 : 2.5} fill={active ? "var(--accent)" : "var(--bg-elevated)"} stroke="var(--accent)" strokeWidth="1.5" />
                    <rect x={pt.x - 8} y={0} width={16} height={svgH} fill="transparent" />
                  </g>
                );
              })}
            </svg>

            <div className="mono-tabular" style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", color: "var(--ink-muted)", marginTop: "0.2rem" }}>
              <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
            </div>
            <p style={{ margin: "0.45rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              Hover any hour dot to inspect real test-set usage—quiet overnight, rising morning, and {String(peakCurveHr).padStart(2, "0")}:00 evening peak.
            </p>
          </div>
        </div>

        {/* 4 Left-Accented KPI Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "var(--space-3)",
            marginTop: "var(--space-6)",
          }}
        >
          {[
            {
              label: "RAW READINGS",
              value: meta.raw_rows.toLocaleString("en-US"),
              sub: `1-min logs · ${outages.total_blocks} outages`,
              border: "var(--accent-cool)",
              specTitle: "Raw Dataset Span",
              specLines: [`${meta.raw_start} → ${meta.raw_end}`, `${meta.raw_columns} columns · ${meta.missing_pct}% missing`],
            },
            {
              label: "PRIMARY ACCURACY (R²)",
              value: `${sameHourR2.toFixed(2)} (${(sameHourR2 * 100).toFixed(1)}%)`,
              sub: `Same-Hour (no Global_intensity) · 1h-Ahead ${(meta.winner_test_r2 * 100).toFixed(1)}%`,
              border: "var(--accent-ok)",
              specTitle: "Primary & Secondary Test R²",
              specLines: [
                `Primary Same-Hour (No Global_intensity) R² = ${sameHourR2.toFixed(6)} (RMSE ${sameHourRmse.toFixed(6)} kW)`,
                `Secondary 1h-Ahead Test R² = ${meta.winner_test_r2.toFixed(6)} (RMSE ${meta.winner_test_rmse.toFixed(6)} kW)`,
                `Model: ${meta.winner_model}`,
              ],
            },
            {
              label: "PRIMARY ERROR (RMSE)",
              value: `${sameHourRmse.toFixed(2)} kW`,
              sub: `Same-Hour · Secondary 1h-Ahead ${meta.winner_test_rmse.toFixed(2)} kW`,
              border: "var(--accent)",
              specTitle: "Primary & Secondary Error Metrics",
              specLines: [
                `Primary Same-Hour RMSE = ${sameHourRmse.toFixed(6)} kW`,
                `Secondary 1h-Ahead RMSE = ${meta.winner_test_rmse.toFixed(6)} kW | MAE = ${meta.winner_test_mae.toFixed(6)} kW`,
                `Evaluated once on ${testSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "4,558"} 1h-ahead hours`,
              ],
            },
            {
              label: "SAFE INPUTS",
              value: `${features.length}`,
              sub: `Past lags, rolling & calendar cols`,
              border: "var(--ink-muted)",
              specTitle: "Leak-Free Input Vector",
              specLines: [`${features.length} past-only inputs`, `Zero same-hour current or future targets`],
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              style={{
                padding: "var(--space-4)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderLeft: `4px solid ${kpi.border}`,
                borderRadius: "var(--radius-md)",
              }}
            >
              <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", fontWeight: 600 }}>
                {kpi.label}
                <TechPopover label="spec" title={kpi.specTitle}>
                  {kpi.specLines.map((ln) => (
                    <div key={ln}>• {ln}</div>
                  ))}
                </TechPopover>
              </div>
              <div className="mono-tabular" style={{ fontSize: "1.45rem", fontWeight: 700, margin: "0.2rem 0" }}>
                {kpi.value}
              </div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>{kpi.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 5-Chapter Interactive Visual Journey */}
      <section data-section="project-journey">
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", marginBottom: "var(--space-4)" }}>
          5-Chapter Interactive Project Story
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
          {/* CHAPTER 1: Data & 71 Outages */}
          <StoryReveal>
            <article
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontWeight: 700, color: "var(--accent)", padding: "0.2rem 0.55rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    01
                  </span>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    The Raw Dataset &amp; {outages.total_blocks} Power Outages
                    <TechPopover label="spec" title="Audit & Resampling Specs">
                      <div>Dataset: {meta.dataset}</div>
                      <div>Missing &apos;?&apos;: {outages.total_missing_minutes.toLocaleString("en-US")} mins ({meta.missing_pct}%)</div>
                      <div>Longest blackout: {outages.blocks[0]?.hours ?? 120.4} hrs</div>
                      <div>Policy: {outages.row_policy.code_rule}</div>
                    </TechPopover>
                  </h3>
                </div>
                <Link href="/data" className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}>
                  Explore Data &amp; Outages →
                </Link>
              </div>

              <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", margin: "0.6rem 0 1rem 0", maxWidth: "70ch" }}>
                Nearly 4 years of 1-minute readings had {outages.total_blocks} meter blackouts (up to {outages.blocks[0]?.hours ?? 120.4} hours long).
                Instead of inventing fake numbers across blackouts, we dropped missing minutes and built clean 1-hour blocks requiring at least 30 valid minutes.
              </p>

              {/* Interactive Minute vs Hourly Aggregation Visual */}
              <div style={{ padding: "var(--space-4)", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", fontWeight: 600 }}>
                    MINUTE-TO-HOUR AGGREGATION
                  </span>
                  <div style={{ display: "flex", gap: "0.35rem" }}>
                    <button
                      type="button"
                      onClick={() => setAggregationView("hourly")}
                      className="mono-tabular"
                      style={{
                        padding: "0.28rem 0.65rem",
                        fontSize: "var(--text-xs)",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border)",
                        backgroundColor: aggregationView === "hourly" ? "var(--accent)" : "var(--bg-elevated)",
                        color: aggregationView === "hourly" ? "#fff" : "var(--ink)",
                        cursor: "pointer",
                      }}
                    >
                      1-Hour Clean Blocks
                    </button>
                    <button
                      type="button"
                      onClick={() => setAggregationView("minute")}
                      className="mono-tabular"
                      style={{
                        padding: "0.28rem 0.65rem",
                        fontSize: "var(--text-xs)",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border)",
                        backgroundColor: aggregationView === "minute" ? "var(--accent)" : "var(--bg-elevated)",
                        color: aggregationView === "minute" ? "#fff" : "var(--ink)",
                        cursor: "pointer",
                      }}
                    >
                      Raw 1-Minute Stream
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", height: "22px", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
                  <div
                    className="story-bar"
                    style={{
                      width: `${aggregationView === "hourly" ? validHourPct : 100 - meta.missing_pct}%`,
                      backgroundColor: "var(--accent-ok)",
                    }}
                    title="Valid readings"
                  />
                  <div
                    className="story-bar"
                    style={{
                      width: `${aggregationView === "hourly" ? outageHourPct : meta.missing_pct}%`,
                      backgroundColor: "var(--accent)",
                    }}
                    title="Outage / skipped gap"
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.6rem", fontSize: "var(--text-xs)" }}>
                  <span className="mono-tabular">
                    {aggregationView === "hourly"
                      ? `${totalValidHours.toLocaleString("en-US")} valid hourly blocks (${validHourPct.toFixed(1)}%)`
                      : `${(meta.raw_rows - outages.total_missing_minutes).toLocaleString("en-US")} valid minutes (${(100 - meta.missing_pct).toFixed(2)}%)`}
                  </span>
                  <span className="mono-tabular" style={{ color: "var(--accent)" }}>
                    {aggregationView === "hourly"
                      ? `${totalOutageOrIncompleteHours.toLocaleString("en-US")} skipped outage/incomplete hours — never bridged`
                      : `${outages.total_missing_minutes.toLocaleString("en-US")} missing '?' minutes across ${outages.total_blocks} blackouts`}
                  </span>
                </div>
              </div>
            </article>
          </StoryReveal>

          {/* CHAPTER 2: 70/15/15 Chronological Split */}
          <StoryReveal delayMs={40}>
            <article
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontWeight: 700, color: "var(--accent)", padding: "0.2rem 0.55rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    02
                  </span>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    Strict Past-to-Future Split (70 / 15 / 15)
                    <TechPopover label="spec" title="Chronological Split Boundaries">
                      <div>Train: {trainSplit?.final_target_start} → {trainSplit?.final_target_end} ({trainSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)</div>
                      <div>Validation: {valSplit?.final_target_start} → {valSplit?.final_target_end} ({valSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)</div>
                      <div>Test: {testSplit?.final_target_start} → {testSplit?.final_target_end} ({testSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)</div>
                    </TechPopover>
                  </h3>
                </div>
                <Link href="/data" className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}>
                  Inspect Split &amp; Lookbacks →
                </Link>
              </div>

              <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", margin: "0.6rem 0 1rem 0", maxWidth: "70ch" }}>
                Compare what happens if you shuffle time-series rows randomly versus locking past, validation, and unseen future months in strict chronological order.
              </p>

              <div style={{ padding: "var(--space-4)", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
                  <button
                    type="button"
                    onClick={() => setSplitMode("chronological")}
                    className="mono-tabular"
                    style={{
                      padding: "0.32rem 0.7rem",
                      fontSize: "var(--text-xs)",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: splitMode === "chronological" ? "var(--accent-ok)" : "var(--bg-elevated)",
                      color: splitMode === "chronological" ? "#fff" : "var(--ink)",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Chronological 70 / 15 / 15 (Honest)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode("random")}
                    className="mono-tabular"
                    style={{
                      padding: "0.32rem 0.7rem",
                      fontSize: "var(--text-xs)",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: splitMode === "random" ? "var(--accent)" : "var(--bg-elevated)",
                      color: splitMode === "random" ? "#fff" : "var(--ink)",
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Random Shuffle (Leaks Future Peaks)
                  </button>
                </div>

                {splitMode === "chronological" ? (
                  <div style={{ display: "flex", height: "28px", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--border)" }}>
                    <div
                      className="story-bar mono-tabular"
                      style={{
                        width: `${totalFinalRows > 0 && trainSplit ? (trainSplit.final_1h_ahead_rows / totalFinalRows) * 100 : 70}%`,
                        backgroundColor: "var(--accent-cool)",
                        color: "#fff",
                        fontSize: "0.7rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                      }}
                    >
                      Train ({trainSplit?.final_1h_ahead_rows.toLocaleString("en-US")})
                    </div>
                    <div
                      className="story-bar mono-tabular"
                      style={{
                        width: `${totalFinalRows > 0 && valSplit ? (valSplit.final_1h_ahead_rows / totalFinalRows) * 100 : 15}%`,
                        backgroundColor: "var(--ink-muted)",
                        color: "#fff",
                        fontSize: "0.7rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                      }}
                    >
                      Val ({valSplit?.final_1h_ahead_rows.toLocaleString("en-US")})
                    </div>
                    <div
                      className="story-bar mono-tabular"
                      style={{
                        width: `${totalFinalRows > 0 && testSplit ? (testSplit.final_1h_ahead_rows / totalFinalRows) * 100 : 15}%`,
                        backgroundColor: "var(--accent-ok)",
                        color: "#fff",
                        fontSize: "0.7rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                      }}
                    >
                      Test ({testSplit?.final_1h_ahead_rows.toLocaleString("en-US")})
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "2px", height: "28px" }}>
                    {["T", "V", "T", "X", "T", "T", "X", "V", "T", "X", "T", "V"].map((tag, idx) => (
                      <div
                        key={idx}
                        className="mono-tabular"
                        style={{
                          backgroundColor: tag === "X" ? "var(--accent)" : tag === "V" ? "var(--ink-muted)" : "var(--accent-cool)",
                          color: "#fff",
                          fontSize: "0.68rem",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: "2px",
                        }}
                      >
                        {tag === "X" ? "Test" : tag === "V" ? "Val" : "Train"}
                      </div>
                    ))}
                  </div>
                )}

                <p style={{ margin: "0.65rem 0 0 0", fontSize: "var(--text-xs)", color: splitMode === "chronological" ? "var(--ink)" : "var(--accent)" }}>
                  {splitMode === "chronological"
                    ? `Past-to-future locked: all ${totalFinalRows.toLocaleString("en-US")} final hourly rows are split by calendar time before any lag features or scalers are computed.`
                    : "Danger: random shuffling mixes 2010 test hours right next to 2010 training hours, letting the model memorize future peaks during training."}
                </p>
              </div>
            </article>
          </StoryReveal>

          {/* CHAPTER 3: Leakage Trap 0.999 -> 0.61 */}
          <StoryReveal delayMs={40}>
            <article
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontWeight: 700, color: "var(--accent)", padding: "0.2rem 0.55rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    03
                  </span>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    Catching the {leakSteps[0].exp?.R2.toFixed(3)} Accuracy Trap
                    <TechPopover label="spec" title="Leakage Experiment Metrics">
                      {leakSteps.map((st) => (
                        <div key={st.label}>
                          • {st.label}: R²={st.exp?.R2.toFixed(6)}, RMSE={st.exp?.RMSE.toFixed(6)} kW
                        </div>
                      ))}
                      <div>Global_intensity Pearson r = {leakage.raw_pearson_global_intensity.toFixed(6)}</div>
                    </TechPopover>
                  </h3>
                </div>
                <Link href="/leakage" className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}>
                  Open Leakage Lab →
                </Link>
              </div>

              <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", margin: "0.6rem 0 1rem 0", maxWidth: "70ch" }}>
                Click through the 3 stages below to see why a {leakSteps[0].exp?.R2.toFixed(3)} R² score was a mirage—and how removing future information revealed our true {meta.winner_test_r2.toFixed(2)} R² forecast.
              </p>

              <div style={{ padding: "var(--space-4)", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
                  {leakSteps.map((st, idx) => (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => setLeakStep(idx as 0 | 1 | 2)}
                      className="mono-tabular"
                      style={{
                        padding: "0.32rem 0.7rem",
                        fontSize: "var(--text-xs)",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--border)",
                        backgroundColor: leakStep === idx ? st.tone : "var(--bg-elevated)",
                        color: leakStep === idx ? "#fff" : "var(--ink)",
                        cursor: "pointer",
                        fontWeight: 600,
                      }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                {activeLeak?.exp && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.35rem" }}>
                      <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", fontWeight: 700, color: activeLeak.tone }}>
                        {activeLeak.badge} · R² = {activeLeak.exp.R2.toFixed(3)}
                      </span>
                      <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                        RMSE: {activeLeak.exp.RMSE.toFixed(3)} kW · {activeLeak.exp.n_features} inputs
                      </span>
                    </div>
                    <div style={{ height: "14px", backgroundColor: "var(--bg-elevated)", borderRadius: "999px", overflow: "hidden", border: "1px solid var(--border)" }}>
                      <div
                        className="story-bar"
                        style={{
                          width: `${Math.max(4, Math.min(100, activeLeak.exp.R2 * 100))}%`,
                          height: "100%",
                          backgroundColor: activeLeak.tone,
                        }}
                      />
                    </div>
                    <p style={{ margin: "0.6rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink)" }}>
                      {activeLeak.explain}
                    </p>
                  </div>
                )}
              </div>
            </article>
          </StoryReveal>

          {/* CHAPTER 4: 5-Model Showdown Across 120 Runs */}
          <StoryReveal delayMs={40}>
            <article
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontWeight: 700, color: "var(--accent)", padding: "0.2rem 0.55rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    04
                  </span>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    5-Model Showdown Across {meta.val_runs_count} Runs
                    <TechPopover label="spec" title="Locked Test Evaluation (1x Only)">
                      {sortedMetrics.map((m) => (
                        <div key={m.model}>
                          • {m.model}: R²={m.R2.toFixed(6)}, RMSE={m.RMSE.toFixed(6)} kW, MAE={m.MAE.toFixed(6)} kW
                        </div>
                      ))}
                    </TechPopover>
                  </h3>
                </div>
                <Link href="/models" className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}>
                  View Model Benchmark →
                </Link>
              </div>

              <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", margin: "0.6rem 0 1rem 0", maxWidth: "70ch" }}>
                After tuning {meta.val_runs_count} configurations on validation data, each model family ran once on the unseen test set. Here is how all {sortedMetrics.length} ranked:
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {sortedMetrics.map((m, idx) => {
                  const isWinner = idx === 0;
                  return (
                    <div
                      key={m.model}
                      style={{
                        padding: "0.75rem 0.9rem",
                        backgroundColor: "var(--bg-sunken)",
                        borderRadius: "var(--radius-sm)",
                        border: isWinner ? "1px solid var(--accent-ok)" : "1px solid var(--border)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                        <span style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>
                          #{idx + 1} {m.model}
                        </span>
                        <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: isWinner ? "var(--accent-ok)" : "var(--ink-muted)", fontWeight: 600 }}>
                          R² {m.R2.toFixed(3)} · RMSE {m.RMSE.toFixed(3)} kW
                        </span>
                      </div>
                      <div style={{ height: "8px", backgroundColor: "var(--bg-elevated)", borderRadius: "999px", overflow: "hidden", margin: "0.4rem 0" }}>
                        <div
                          className="story-bar"
                          style={{
                            width: `${Math.max(10, m.R2 * 100)}%`,
                            height: "100%",
                            backgroundColor: isWinner ? "var(--accent-ok)" : "var(--accent-cool)",
                          }}
                        />
                      </div>
                      <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                        {describeModelPlain(m.model)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </article>
          </StoryReveal>

          {/* CHAPTER 5: 23 Features -> Live FastAPI Forecast */}
          <StoryReveal delayMs={40}>
            <article
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span className="mono-tabular" style={{ fontWeight: 700, color: "var(--accent)", padding: "0.2rem 0.55rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    05
                  </span>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    {features.length} Safe Inputs → Live FastAPI Forecast
                    <TechPopover label="spec" title="Full-Stack Serving Architecture">
                      <div>Input vector: {features.length} leak-free columns</div>
                      <div>FastAPI endpoints: /health, /sample, /predict</div>
                      <div>Model artifact: backend/models/hgb_model.joblib</div>
                    </TechPopover>
                  </h3>
                </div>
                <Link href="/forecast" className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}>
                  Launch Live Forecast Studio →
                </Link>
              </div>

              <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", margin: "0.6rem 0 1rem 0", maxWidth: "70ch" }}>
                Every live prediction combines {features.length} past-only signals grouped into {featureGroups.length} families, fed straight into our locked {meta.winner_model} model.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: "var(--space-3)",
                  marginBottom: "var(--space-4)",
                }}
              >
                {featureGroups.map((grp) => (
                  <div
                    key={grp.group}
                    style={{
                      padding: "0.75rem",
                      backgroundColor: "var(--bg-sunken)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", fontWeight: 700, color: "var(--accent)" }}>
                      {grp.items.length} {grp.group}
                    </div>
                    <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginTop: "0.25rem" }}>
                      {grp.items.slice(0, 2).map((i) => i.name).join(", ")}
                      {grp.items.length > 2 ? ` +${grp.items.length - 2} more` : ""}
                    </div>
                  </div>
                ))}
              </div>

              {/* Direct Route CTAs */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {[
                  { href: "/leakage", label: "Leakage Lab" },
                  { href: "/data", label: "Data & Outages" },
                  { href: "/models", label: "Model Benchmark" },
                  { href: "/forecast", label: "Live Forecast" },
                  { href: "/viva", label: "Viva Q&A" },
                ].map((nav) => (
                  <Link
                    key={nav.href}
                    href={nav.href}
                    className="btn-tactile mono-tabular"
                    style={{
                      padding: "0.45rem 0.85rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: nav.href === "/forecast" ? "var(--accent)" : "var(--bg-sunken)",
                      color: nav.href === "/forecast" ? "#fff" : "var(--ink)",
                      fontSize: "var(--text-xs)",
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    {nav.label} →
                  </Link>
                ))}
              </div>
            </article>
          </StoryReveal>
        </div>
      </section>
    </div>
  );
}
