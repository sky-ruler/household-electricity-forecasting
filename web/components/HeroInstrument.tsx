"use client";

import React, { useEffect, useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { line as d3Line } from "d3-shape";
import type { LeakageData, MetaData, PresentationBeat } from "@/lib/data/schemas";
import { MechanicalRegister } from "./MechanicalRegister";

interface ScenarioPreview {
  id: string;
  description: string;
  points: { target_datetime: string; actual: number; hgb_pred: number }[];
}

interface HeroInstrumentProps {
  meta: MetaData;
  leakage: LeakageData;
  beats: PresentationBeat[];
  scenarios: Record<string, ScenarioPreview>;
}

export function HeroInstrument({ meta, leakage, beats, scenarios }: HeroInstrumentProps) {
  const [beatIdx, setBeatIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Extract the 3 R² ladder rungs dynamically from leakage.json
  const ladder = useMemo(() => {
    const exps = leakage.experiments;
    const leaky = exps.find((e) => e.experiment.includes("LEAKY - Linear")) ?? exps[0];
    const honestSh = exps.find((e) => e.experiment.includes("WITHOUT Global_intensity")) ?? exps[2];
    const honest1h = exps.find((e) => e.experiment.includes("1h-Ahead")) ?? exps[3];

    const drop1 = honestSh.R2 - leaky.R2;
    const drop2 = honest1h.R2 - honestSh.R2;

    return {
      leaky,
      honestSh,
      honest1h,
      drop1,
      drop2,
    };
  }, [leakage]);

  // Map beat 0..4 to which R² value is shown on the 6-wheel register
  const activeR2 = useMemo(() => {
    if (beatIdx <= 1) return ladder.leaky.R2; // 0.999113
    if (beatIdx === 2) return ladder.honestSh.R2; // 0.839500
    return ladder.honest1h.R2; // 0.608668
  }, [beatIdx, ladder]);

  const activeLabel = useMemo(() => {
    if (beatIdx <= 1) return `${ladder.leaky.experiment} · R²`;
    if (beatIdx === 2) return `${ladder.honestSh.experiment} · R²`;
    return `${ladder.honest1h.experiment} · R²`;
  }, [beatIdx, ladder]);

  const isFinalBeat = beatIdx === beats.length - 1;

  // Read-mode auto-play (honors prefers-reduced-motion)
  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setBeatIdx((prev) => (prev + 1) % beats.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, [playing, beats.length]);

  // Keyboard navigation: Right/Left arrow stepping in Present Mode, Esc jumps to final state
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const isPresent = document.documentElement.getAttribute("data-present") === "true";

      if (e.key === "Escape") {
        setPlaying(false);
        setBeatIdx(beats.length - 1);
        return;
      }

      if (isPresent && e.key === "ArrowRight") {
        e.preventDefault();
        setPlaying(false);
        setBeatIdx((prev) => Math.min(beats.length - 1, prev + 1));
      } else if (isPresent && e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        setBeatIdx((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [beats.length]);

  // Build compact SVG sparkline for Scenario A (using d3-scale + d3-shape)
  const spark = useMemo(() => {
    const sc = scenarios["A"] ?? Object.values(scenarios)[0];
    if (!sc || sc.points.length === 0) return null;
    const pts = sc.points.slice(0, 72); // 72h preview
    const w = 420;
    const h = 92;
    const x = scaleLinear().domain([0, pts.length - 1]).range([8, w - 8]);
    const maxY = Math.max(...pts.map((p) => Math.max(p.actual, p.hgb_pred)), 1);
    const y = scaleLinear().domain([0, maxY]).range([h - 10, 10]);

    const actualPath = d3Line<(typeof pts)[number]>()
      .x((_, i) => x(i))
      .y((d) => y(d.actual))(pts);
    const predPath = d3Line<(typeof pts)[number]>()
      .x((_, i) => x(i))
      .y((d) => y(d.hgb_pred))(pts);

    return { label: sc.description, actualPath: actualPath ?? "", predPath: predPath ?? "", w, h };
  }, [scenarios]);

  const currentBeat = beats[beatIdx] ?? beats[0];
  if (!currentBeat || !ladder.leaky || !ladder.honestSh || !ladder.honest1h) {
    return null;
  }

  return (
    <section
      data-section="hero"
      style={{
        padding: "var(--space-8) var(--space-6)",
        maxWidth: "74rem",
        margin: "0 auto",
      }}
    >
      <div style={{ marginBottom: "var(--space-6)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          {meta.group} · {meta.dataset} · {meta.raw_rows.toLocaleString()} MINUTE ROWS
        </p>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-2xl)", margin: "0.3rem 0" }}>
          The Honest R²
        </h1>
        <p style={{ color: "var(--ink-muted)", maxWidth: "46rem", margin: 0 }}>
          Why a 0.9991 score can be a physics-formula illusion—and how stripping same-hour current reveals honest
          1-hour-ahead forecasting.
        </p>
      </div>

      {/* Main 2-column instrument grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: "var(--space-6)",
          alignItems: "stretch",
        }}
      >
        {/* Left: Six-wheel mechanical register + Beat controls */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <MechanicalRegister
            value={activeR2}
            rmse={meta.winner_test_rmse}
            label={activeLabel}
            highlighted={isFinalBeat}
          />

          {/* Beat narrative box + controls */}
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "var(--space-2)",
                marginBottom: "var(--space-2)",
              }}
            >
              <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)" }}>
                BEAT {currentBeat.beat + 1} / {beats.length} · {currentBeat.key_metric}
              </span>
              <div style={{ display: "flex", gap: "0.35rem" }}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setBeatIdx((p) => Math.max(0, p - 1));
                  }}
                  disabled={beatIdx === 0}
                  className="mono-tabular"
                  style={{
                    padding: "0.2rem 0.5rem",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg)",
                    color: "var(--ink)",
                    cursor: beatIdx === 0 ? "not-allowed" : "pointer",
                    fontSize: "var(--text-xs)",
                  }}
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="mono-tabular"
                  style={{
                    padding: "0.2rem 0.55rem",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: playing ? "var(--accent)" : "var(--bg)",
                    color: playing ? "#fff" : "var(--ink)",
                    cursor: "pointer",
                    fontSize: "var(--text-xs)",
                  }}
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setBeatIdx((p) => Math.min(beats.length - 1, p + 1));
                  }}
                  disabled={isFinalBeat}
                  className="mono-tabular"
                  style={{
                    padding: "0.2rem 0.5rem",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--bg)",
                    color: "var(--ink)",
                    cursor: isFinalBeat ? "not-allowed" : "pointer",
                    fontSize: "var(--text-xs)",
                  }}
                >
                  Next
                </button>
              </div>
            </div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: "0 0 0.3rem 0" }}>
              {currentBeat.title}
            </h2>
            <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
              {currentBeat.spoken_cue}
            </p>
            <div style={{ display: "flex", gap: "0.35rem", marginTop: "var(--space-3)" }}>
              {beats.map((b, idx) => (
                <button
                  key={b.beat}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setBeatIdx(idx);
                  }}
                  aria-label={`Go to beat ${idx + 1}: ${b.title}`}
                  style={{
                    flex: 1,
                    height: "6px",
                    borderRadius: "999px",
                    border: "none",
                    cursor: "pointer",
                    backgroundColor: idx === beatIdx ? "var(--accent)" : "var(--border)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: Dynamic R² Ladder + Scenario Preview */}
        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "var(--space-4)",
          }}
        >
          <div>
            <div
              className="mono-tabular"
              style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginBottom: "var(--space-3)" }}
            >
              R² INTEGRITY LADDER (COMPUTED FROM LEAKAGE.JSON)
            </div>

            {/* Rung 1 */}
            <div style={{ marginBottom: "var(--space-3)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-sm)" }}>
                <span>{ladder.leaky.experiment}</span>
                <strong className="mono-tabular">{ladder.leaky.R2.toFixed(6)}</strong>
              </div>
              <div style={{ height: "8px", backgroundColor: "var(--bg-sunken)", borderRadius: "4px", marginTop: "4px" }}>
                <div
                  style={{
                    width: `${ladder.leaky.R2 * 100}%`,
                    height: "100%",
                    backgroundColor: "var(--accent-warn)",
                    borderRadius: "4px",
                  }}
                />
              </div>
            </div>

            {/* Drop 1 */}
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginBottom: "var(--space-3)" }}>
              ↓ Drop 1 (remove Global_intensity): {ladder.drop1.toFixed(6)} (RMSE {ladder.leaky.RMSE.toFixed(4)} →{" "}
              {ladder.honestSh.RMSE.toFixed(4)} kW)
            </div>

            {/* Rung 2 */}
            <div style={{ marginBottom: "var(--space-3)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-sm)" }}>
                <span>{ladder.honestSh.experiment}</span>
                <strong className="mono-tabular">{ladder.honestSh.R2.toFixed(6)}</strong>
              </div>
              <div style={{ height: "8px", backgroundColor: "var(--bg-sunken)", borderRadius: "4px", marginTop: "4px" }}>
                <div
                  style={{
                    width: `${ladder.honestSh.R2 * 100}%`,
                    height: "100%",
                    backgroundColor: "var(--accent-cool)",
                    borderRadius: "4px",
                  }}
                />
              </div>
            </div>

            {/* Drop 2 */}
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginBottom: "var(--space-3)" }}>
              ↓ Drop 2 (forecast 1h ahead): {ladder.drop2.toFixed(6)} (RMSE {ladder.honestSh.RMSE.toFixed(4)} →{" "}
              {ladder.honest1h.RMSE.toFixed(4)} kW)
            </div>

            {/* Rung 3 (Honest 1h-Ahead Winner) */}
            <div
              style={{
                padding: "var(--space-3)",
                borderRadius: "var(--radius-sm)",
                border: isFinalBeat ? "1.5px solid var(--accent)" : "1px solid var(--border)",
                backgroundColor: isFinalBeat ? "var(--bg-sunken)" : "transparent",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-sm)" }}>
                <strong>{ladder.honest1h.experiment}</strong>
                <strong className="mono-tabular" style={{ color: isFinalBeat ? "var(--accent)" : "var(--ink)" }}>
                  {ladder.honest1h.R2.toFixed(6)}
                </strong>
              </div>
              <div style={{ height: "8px", backgroundColor: "var(--bg-sunken)", borderRadius: "4px", marginTop: "4px" }}>
                <div
                  style={{
                    width: `${ladder.honest1h.R2 * 100}%`,
                    height: "100%",
                    backgroundColor: "var(--accent)",
                    borderRadius: "4px",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Scenario Trace Sparkline */}
          {spark && (
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: "var(--space-3)" }}>
              <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                TEST TRACE PREVIEW · {spark.label} (Actual vs. HGB)
              </div>
              <svg viewBox={`0 0 ${spark.w} ${spark.h}`} style={{ width: "100%", height: "92px", marginTop: "0.35rem" }}>
                <path d={spark.actualPath} fill="none" stroke="var(--ink-muted)" strokeWidth="1.5" opacity="0.6" />
                <path d={spark.predPath} fill="none" stroke="var(--accent)" strokeWidth="1.8" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
