"use client";

import React from "react";
import Link from "next/link";
import type { LeakageData, MetaData, OutagesData, SplitRow } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface OverviewClientProps {
  meta: MetaData;
  outages: OutagesData;
  splits: SplitRow[];
  leakage: LeakageData;
}

export function OverviewClient({ meta, outages, splits, leakage }: OverviewClientProps) {
  const leakyExp = leakage.experiments.find((e) => e.experiment.includes("LEAKY - Linear")) ?? leakage.experiments[0];
  const trainSplit = splits.find((s) => s.split === "train");
  const valSplit = splits.find((s) => s.split === "val");
  const testSplit = splits.find((s) => s.split === "test");

  const chapters = [
    {
      num: "01",
      title: "The Raw Dataset & 71 Power Outages",
      href: "/data",
      cta: "Explore Data & Outages",
      challenge: `Nearly 4 years of 1-minute meter readings (${meta.raw_rows.toLocaleString("en-US")} rows) had ${outages.total_blocks} sudden power-meter blackouts—up to 5 days long.`,
      solution: "Instead of guessing fake numbers across 5-day gaps, we dropped missing minutes inside each split and resampled to 1-hour blocks requiring at least 30 valid minutes.",
      techTitle: "Audit & Resampling Specs",
      techLines: [
        `Dataset: ${meta.dataset}`,
        `Missing '?': ${outages.total_missing_minutes.toLocaleString("en-US")} mins (${meta.missing_pct}%) in ${outages.total_blocks} blocks`,
        `Longest outage: ${outages.blocks[0]?.hours ?? 120.4} hrs`,
        `Hourly policy: min_count=30 + contiguous clock grid`,
      ],
    },
    {
      num: "02",
      title: "Strict Past-to-Future Split (70 / 15 / 15)",
      href: "/data",
      cta: "Inspect Split & Lookbacks",
      challenge: "Shuffling time-series rows randomly lets a model peek at 7:02 PM in training to guess 7:01 PM—cheating with future data.",
      solution: "We sliced the timeline strictly chronologically first (2006–2009 Train, 2009–2010 Validation, May–Nov 2010 Test) before any cleaning, scaling, or lag creation.",
      techTitle: "Chronological Split Counts",
      techLines: [
        `Train (70%): ${trainSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "23,576"} hourly rows`,
        `Validation (15%): ${valSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "4,800"} hourly rows`,
        `Test (15%): ${testSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "4,558"} hourly rows`,
        `Features: ${meta.num_features} gap-safe lag, rolling & calendar cols`,
      ],
    },
    {
      num: "03",
      title: "Catching the 0.999 Accuracy Trap",
      href: "/leakage",
      cta: "Open Leakage Lab",
      challenge: `Including same-hour electric current produced a suspiciously "perfect" ${leakyExp?.R2.toFixed(3) ?? "0.999"} R² score—because P ≈ V × I / 1000 gives away the answer.`,
      solution: `We stripped same-hour current (r = ${leakage.raw_pearson_global_intensity.toFixed(4)}) and framed the primary task as honest 1-hour-ahead forecasting (${meta.winner_test_r2.toFixed(2)} R²).`,
      techTitle: "Leakage Comparison (test_same_hour vs test_1h)",
      techLines: [
        `Leaky same-hour R² = ${leakyExp?.R2.toFixed(6) ?? "0.999113"} (RMSE ${leakyExp?.RMSE.toFixed(6) ?? "0.021206"} kW)`,
        `Honest 1h-ahead R² = ${meta.winner_test_r2.toFixed(6)} (RMSE ${meta.winner_test_rmse.toFixed(6)} kW)`,
        `Global_intensity correlation: r = ${leakage.raw_pearson_global_intensity.toFixed(6)}`,
      ],
    },
    {
      num: "04",
      title: "120 Experiments & Model Selection",
      href: "/models",
      cta: "View Model Benchmark",
      challenge: "An unrestricted Decision Tree memorized the training data (0.00 kW error) but failed badly on unseen validation hours (0.82 kW error).",
      solution: `Across ${meta.val_runs_count} validation experiments, pruning trees and using sequential boosting (HistGradientBoosting) generalized best—winning on held-out test data at ${meta.winner_test_rmse.toFixed(2)} kW RMSE.`,
      techTitle: "Winner Test Metrics",
      techLines: [
        `Winner: ${meta.winner_model}`,
        `Test MAE = ${meta.winner_test_mae.toFixed(6)} kW | RMSE = ${meta.winner_test_rmse.toFixed(6)} kW`,
        `Test R² = ${meta.winner_test_r2.toFixed(6)} | Adj R² = ${meta.winner_test_adj_r2.toFixed(6)}`,
      ],
    },
    {
      num: "05",
      title: "Full-Stack Live Demo & Verification",
      href: "/forecast",
      cta: "Launch Live Forecast Studio",
      challenge: "Static notebook screenshots are hard to inspect during a live viva defense and cannot test custom What-If scenarios.",
      solution: "We exported 13 Zod-verified JSON artifacts, served the locked joblib model via FastAPI, and built an interactive What-If simulator, 6-figure gallery, and Viva Q&A.",
      techTitle: "Full-Stack Architecture",
      techLines: [
        "Backend: FastAPI + backend/models/hgb_model.joblib (/health, /sample, /predict)",
        "Frontend: Next.js App Router + uPlot + d3-scale + Fuse.js",
        "All 13 JSON datasets verified via scripts/verify-metrics.ts",
      ],
    },
  ];

  return (
    <div className="page-container page-enter">
      {/* Project Journey Hero Header */}
      <section data-section="overview-hero" style={{ marginBottom: "clamp(2.5rem, 5vw, 4rem)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          {meta.group} · UCI Dataset ID 235 · Household Electricity Forecasting
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
            lineHeight: 1.12,
            margin: "0.55rem 0 1rem 0",
            maxWidth: "22ch",
          }}
        >
          How We Built an Honest Household Electricity Forecaster
        </h1>
        <p style={{ fontSize: "var(--text-lg)", color: "var(--ink-muted)", maxWidth: "58ch", margin: 0 }}>
          From 2 million noisy 1-minute readings and 71 meter blackouts to a leak-free, live 1-hour-ahead predictor—here
          is every problem we hit and how we solved it.
        </p>

        {/* 3 Clean Headline Stat Pills with TechPopover */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--space-3)",
            marginTop: "var(--space-6)",
          }}
        >
          <div
            style={{
              padding: "0.65rem 1rem",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <span className="mono-tabular" style={{ fontWeight: 700, fontSize: "var(--text-base)" }}>
              {meta.raw_rows.toLocaleString("en-US")}
            </span>{" "}
            <span style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>raw readings</span>
            <TechPopover label="spec" title="Raw Dataset Span">
              <div>{meta.raw_start} → {meta.raw_end}</div>
              <div>{meta.raw_columns} columns · {outages.total_blocks} outage blocks</div>
            </TechPopover>
          </div>

          <div
            style={{
              padding: "0.65rem 1rem",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <span className="mono-tabular" style={{ fontWeight: 700, fontSize: "var(--text-base)", color: "var(--accent)" }}>
              {meta.winner_test_r2.toFixed(2)} R²
            </span>{" "}
            <span style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>honest accuracy</span>
            <TechPopover label="spec" title="Exact Test R² & Adjusted R²">
              <div>R² = {meta.winner_test_r2.toFixed(6)}</div>
              <div>Adjusted R² = {meta.winner_test_adj_r2.toFixed(6)}</div>
              <div>Model: {meta.winner_model}</div>
            </TechPopover>
          </div>

          <div
            style={{
              padding: "0.65rem 1rem",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <span className="mono-tabular" style={{ fontWeight: 700, fontSize: "var(--text-base)" }}>
              {meta.winner_test_rmse.toFixed(2)} kW
            </span>{" "}
            <span style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>test RMSE</span>
            <TechPopover label="spec" title="Exact Test Error Metrics">
              <div>RMSE = {meta.winner_test_rmse.toFixed(6)} kW</div>
              <div>MAE = {meta.winner_test_mae.toFixed(6)} kW</div>
              <div>Evaluated once on {testSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "4,558"} unseen hours</div>
            </TechPopover>
          </div>
        </div>

        {/* Primary CTAs */}
        <div style={{ marginTop: "var(--space-6)", display: "flex", gap: "var(--space-3)", flexWrap: "wrap", alignItems: "center" }}>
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
              padding: "0.68rem 1.15rem",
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
            href="/viva"
            className="mono-tabular"
            style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", textDecoration: "underline", marginLeft: "0.25rem" }}
          >
            Viva Q&amp;A &amp; Proof of Work
          </Link>
        </div>
      </section>

      {/* 5-Chapter Visual Journey Timeline */}
      <section data-section="project-journey">
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", marginBottom: "var(--space-4)" }}>
          5-Chapter Project Journey
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          {chapters.map((ch) => (
            <article
              key={ch.num}
              className="card-interactive"
              style={{
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                display: "grid",
                gridTemplateColumns: "auto 1fr",
                gap: "var(--space-4)",
                alignItems: "start",
              }}
            >
              <div
                className="mono-tabular"
                style={{
                  fontSize: "var(--text-lg)",
                  fontWeight: 700,
                  color: "var(--accent)",
                  padding: "0.25rem 0.6rem",
                  backgroundColor: "var(--bg-sunken)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                }}
              >
                {ch.num}
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                  <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: 0 }}>
                    {ch.title}
                    <TechPopover label="spec" title={ch.techTitle}>
                      {ch.techLines.map((ln) => (
                        <div key={ln}>• {ln}</div>
                      ))}
                    </TechPopover>
                  </h3>
                  <Link
                    href={ch.href}
                    className="mono-tabular"
                    style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}
                  >
                    {ch.cta} →
                  </Link>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: "var(--space-4)",
                    marginTop: "var(--space-3)",
                    fontSize: "var(--text-sm)",
                  }}
                >
                  <div>
                    <span className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)", fontWeight: 600 }}>
                      CHALLENGE
                    </span>
                    <p style={{ margin: "0.2rem 0 0 0", color: "var(--ink-muted)" }}>{ch.challenge}</p>
                  </div>
                  <div>
                    <span className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent-ok)", fontWeight: 600 }}>
                      HOW WE SOLVED IT
                    </span>
                    <p style={{ margin: "0.2rem 0 0 0", color: "var(--ink)" }}>{ch.solution}</p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
