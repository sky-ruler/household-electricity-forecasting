"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type {
  FeatureInfo,
  LeakageData,
  MetaData,
  OutagesData,
  OverfitTraces,
  SameHourSummary,
  SplitRow,
  TestMetric,
} from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

type PriorityKey = "all" | "P1" | "P2" | "P3" | "P4";

interface FaqEntry {
  id: string;
  priority: "P1" | "P2" | "P3" | "P4";
  categoryLabel: string;
  question: string;
  answer: string;
  techTitle: string;
  techLines: string[];
  linkHref?: string;
  linkLabel?: string;
}

interface FaqsClientProps {
  meta: MetaData;
  splits: SplitRow[];
  outages: OutagesData;
  leakage: LeakageData;
  metrics: TestMetric[];
  features: FeatureInfo[];
  overfit: OverfitTraces;
  sameHour: SameHourSummary;
}

const PRIORITY_FILTERS: { key: PriorityKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "P1", label: "P1 · What We Did" },
  { key: "P2", label: "P2 · Why We Did It" },
  { key: "P3", label: "P3 · How We Did It" },
  { key: "P4", label: "P4 · Architecture" },
];

export function FaqsClient({
  meta,
  splits,
  outages,
  leakage,
  metrics,
  features,
  overfit,
  sameHour,
}: FaqsClientProps) {
  const [filter, setFilter] = useState<PriorityKey>("all");

  const trainSplit = splits.find((s) => s.split === "train");
  const valSplit = splits.find((s) => s.split === "val");
  const testSplit = splits.find((s) => s.split === "test");
  const leakyExp =
    leakage.experiments.find((e) => e.experiment.includes("LEAKY - Linear")) ??
    leakage.experiments[0];
  const sortedMetrics = useMemo(
    () => [...metrics].sort((a, b) => b.R2 - a.R2),
    [metrics]
  );
  const winner = sortedMetrics[0];
  const runnerUp = sortedMetrics[1];
  const totalFinalRows = splits.reduce((acc, s) => acc + s.final_1h_ahead_rows, 0);

  const faqs: FaqEntry[] = useMemo(
    () => [
      // P1: What We Did
      {
        id: "p1-goal",
        priority: "P1",
        categoryLabel: "P1 · What We Did",
        question: "What problem does this project solve?",
        answer: `We built an honest 1-hour-ahead household electricity forecaster using ${meta.raw_rows.toLocaleString("en-US")} 1-minute meter readings from ${meta.dataset}, predicting the next hour's average power draw (${meta.target}) in kilowatts.`,
        techTitle: "Problem & Target Spec",
        techLines: [
          `Dataset: ${meta.dataset} (${meta.raw_start} → ${meta.raw_end})`,
          `Target: ${meta.target} (1-hour-ahead mean kW)`,
          `Final clean hourly rows: ${totalFinalRows.toLocaleString("en-US")}`,
        ],
        linkHref: "/",
        linkLabel: "Project Story",
      },
      {
        id: "p1-winner",
        priority: "P1",
        categoryLabel: "P1 · What We Did",
        question: "Which model won and what is its real test accuracy?",
        answer: `${meta.winner_model} won across ${metrics.length} evaluated model families: our primary Same-Hour estimator (no Global_intensity) achieves ${(sameHour.R2 * 100).toFixed(1)}% R² (${sameHour.RMSE.toFixed(2)} kW RMSE), and our secondary 1-Hour-Ahead future forecaster achieves ${(meta.winner_test_r2 * 100).toFixed(1)}% R² (${meta.winner_test_rmse.toFixed(2)} kW RMSE).`,
        techTitle: "Locked Test Metrics (Primary & Secondary)",
        techLines: [
          `Primary Same-Hour (17 features, n=${sameHour.test_rows.toLocaleString("en-US")}): R² = ${sameHour.R2.toFixed(6)} | RMSE = ${sameHour.RMSE.toFixed(6)} kW | MAE = ${sameHour.MAE.toFixed(6)} kW`,
          `Secondary 1h-Ahead (23 features, n=${testSplit?.final_1h_ahead_rows.toLocaleString("en-US") ?? "4,558"}): R² = ${meta.winner_test_r2.toFixed(6)} | RMSE = ${meta.winner_test_rmse.toFixed(6)} kW | MAE = ${meta.winner_test_mae.toFixed(6)} kW`,
          `1h-Ahead Runner-up: ${runnerUp?.model ?? "RandomForest"} (R² = ${runnerUp?.R2.toFixed(6) ?? "0.602315"})`,
        ],
        linkHref: "/models",
        linkLabel: "Model Benchmark",
      },
      {
        id: "p1-outputs",
        priority: "P1",
        categoryLabel: "P1 · What We Did",
        question: "What inputs does the live model actually use?",
        answer: `Every forecast uses ${features.length} leak-free inputs—past power lags, rolling averages, sub-meter readings, voltage, and cyclical calendar time—so it never touches future or same-hour answers.`,
        techTitle: "23-Feature Vector Breakdown",
        techLines: [
          `Total features: ${features.length} (from past hours only)`,
          `Includes: lag_1h, lag_2h, lag_3h, lag_24h, lag_168h, rolling means/stds, hour/day sin-cos`,
        ],
        linkHref: "/forecast",
        linkLabel: "Live Forecast",
      },

      // P2: Why We Did It
      {
        id: "p2-leakage",
        priority: "P2",
        categoryLabel: "P2 · Why We Did It",
        question: `Why did we reject the ${leakyExp?.R2.toFixed(3) ?? "0.999"} R² result as data leakage?`,
        answer: `Including same-hour electric current gives away the answer via Ohm's law (P ≈ V × I / 1000), inflating R² to ${leakyExp?.R2.toFixed(3) ?? "0.999"}. Removing same-hour current and predicting 1 hour ahead gives an honest ${meta.winner_test_r2.toFixed(2)} R².`,
        techTitle: "Leakage Audit Evidence",
        techLines: [
          `Global_intensity Pearson r = ${leakage.raw_pearson_global_intensity.toFixed(6)}`,
          `Leaky Linear R² = ${leakyExp?.R2.toFixed(6) ?? "0.999113"} (RMSE = ${leakyExp?.RMSE.toFixed(6) ?? "0.021206"} kW)`,
          `Honest 1h-ahead HGB R² = ${meta.winner_test_r2.toFixed(6)}`,
        ],
        linkHref: "/leakage",
        linkLabel: "Leakage Lab",
      },
      {
        id: "p2-outages",
        priority: "P2",
        categoryLabel: "P2 · Why We Did It",
        question: `Why did we drop ${outages.total_blocks} power outages instead of filling them in?`,
        answer: `Missing meter blocks lasted up to ${outages.blocks[0]?.hours ?? 120.4} hours; interpolating across a 5-day blackout invents fake electricity patterns. Dropping missing minutes inside each split keeps every hour grounded in real measurements.`,
        techTitle: "Outage & Missingness Policy",
        techLines: [
          `Missing '?' rows: ${outages.total_missing_minutes.toLocaleString("en-US")} (${meta.missing_pct}%) across ${outages.total_blocks} blocks`,
          `Longest blackout: ${outages.blocks[0]?.hours ?? 120.4} hrs (${outages.blocks[0]?.start} → ${outages.blocks[0]?.end})`,
          `Rule: ${outages.row_policy.code_rule}`,
        ],
        linkHref: "/data",
        linkLabel: "Data & Outages",
      },
      {
        id: "p2-split",
        priority: "P2",
        categoryLabel: "P2 · Why We Did It",
        question: "Why use a strict 70 / 15 / 15 chronological split instead of random shuffling?",
        answer: `Random shuffling mixes future 2010 hours right next to training hours, letting models peek at nearby peaks. Slicing past-to-future first guarantees the test set is genuinely unseen future time.`,
        techTitle: "Chronological Split Boundaries",
        techLines: [
          `Train (70%): ${trainSplit?.final_target_start} → ${trainSplit?.final_target_end} (${trainSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)`,
          `Val (15%): ${valSplit?.final_target_start} → ${valSplit?.final_target_end} (${valSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)`,
          `Test (15%): ${testSplit?.final_target_start} → ${testSplit?.final_target_end} (${testSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows)`,
        ],
        linkHref: "/data",
        linkLabel: "Split Method",
      },
      {
        id: "p2-overfit",
        priority: "P2",
        categoryLabel: "P2 · Why We Did It",
        question: "Why did we prune Decision Trees and choose HistGradientBoosting?",
        answer: `An unpruned tree memorized the training set (${overfit.unpruned_train_rmse.toFixed(2)} kW error) but failed on validation (${overfit.unpruned_val_rmse.toFixed(2)} kW). Pruning stabilized it (${overfit.pruned_val_rmse.toFixed(2)} kW), and sequential boosting captured peaks even better.`,
        techTitle: "Overfitting vs Generalization",
        techLines: [
          `Unpruned Tree: Train RMSE = ${overfit.unpruned_train_rmse.toFixed(6)} | Val RMSE = ${overfit.unpruned_val_rmse.toFixed(6)}`,
          `Pruned Tree: Train RMSE = ${overfit.pruned_train_rmse.toFixed(6)} | Val RMSE = ${overfit.pruned_val_rmse.toFixed(6)}`,
          `Test Winner (HGB): Test RMSE = ${meta.winner_test_rmse.toFixed(6)} kW`,
        ],
        linkHref: "/models",
        linkLabel: "Overfitting Proof",
      },

      // P3: How We Did It
      {
        id: "p3-resample",
        priority: "P3",
        categoryLabel: "P3 · How We Did It",
        question: "How did we turn 2 million 1-minute readings into clean 1-hour blocks?",
        answer: `Inside each split separately, we dropped '?' rows, resampled to 1-hour averages requiring at least 30 valid minutes per hour, and reindexed onto a contiguous clock grid so lag offsets never jump over blackouts.`,
        techTitle: "Resampling & Contiguous Grid",
        techLines: [
          `Threshold: min_count = 30 valid minutes per 1-hour bin`,
          `Grid: contiguous 1h clock index preserves exact 1h, 24h, and 168h spacing`,
          `Any incomplete/outage hour stays NaN and is dropped cleanly after lag creation`,
        ],
        linkHref: "/data",
        linkLabel: "Lookback Probe",
      },
      {
        id: "p3-tuning",
        priority: "P3",
        categoryLabel: "P3 · How We Did It",
        question: `How did we run ${meta.val_runs_count} experiments without overfitting the test set?`,
        answer: `All ${meta.val_runs_count} hyperparameter combinations were trained on the 70% training split and scored strictly on the 15% validation split. The test set stayed locked until the final 5-model evaluation.`,
        techTitle: "Validation-Only Tuning Protocol",
        techLines: [
          `Total logged validation runs: ${meta.val_runs_count}`,
          `Scalers & feature stats fit on Train split only`,
          `Test split (${testSplit?.final_1h_ahead_rows.toLocaleString("en-US")} rows) used exactly once`,
        ],
        linkHref: "/models",
        linkLabel: "120 Runs Explorer",
      },
      {
        id: "p3-cyclical",
        priority: "P3",
        categoryLabel: "P3 · How We Did It",
        question: "How do we represent time-of-day and day-of-week without breaking midnight?",
        answer: `We encode hour-of-day (0–23) and day-of-week (0–6) using sine and cosine pairs so 11:00 PM sits right next to midnight instead of jumping from 23 back to 0.`,
        techTitle: "Cyclical Encoding",
        techLines: [
          `Features: hour_sin, hour_cos, dow_sin, dow_cos`,
          `Preserves circular continuity across midnight and Sunday → Monday`,
        ],
      },

      // P4: Architecture & Proof
      {
        id: "p4-backend",
        priority: "P4",
        categoryLabel: "P4 · Architecture",
        question: "How does the live forecast work end-to-end?",
        answer: `A FastAPI backend loads our locked ${meta.winner_model} model (hgb_model.joblib) and exposes /health, /sample, and /predict endpoints, while the Next.js frontend sends 23 past-hour inputs and plots the response.`,
        techTitle: "Serving & Verification Stack",
        techLines: [
          `Backend: FastAPI + backend/models/hgb_model.joblib`,
          `Frontend: Next.js App Router + Zod schema validation`,
          `All 13 JSON artifacts verified via web/scripts/verify-metrics.ts`,
        ],
        linkHref: "/viva",
        linkLabel: "Proof of Work",
      },
      {
        id: "p4-limits",
        priority: "P4",
        categoryLabel: "P4 · Architecture",
        question: "What are the main limitations of this model?",
        answer: `It forecasts a single French household from 2006–2010 without weather/temperature inputs, so unexpected appliance spikes or multi-day meter blackouts cannot be predicted in advance.`,
        techTitle: "Scope & Limitations",
        techLines: [
          `Single household (Sceaux, France) — not a multi-home grid benchmark`,
          `No weather/temperature columns in UCI Dataset ID 235`,
          `Outage gaps > 30 mins/hr are skipped rather than bridged`,
        ],
      },
    ],
    [features.length, leakage.raw_pearson_global_intensity, leakyExp, meta, metrics.length, outages, overfit, runnerUp, sameHour, testSplit, totalFinalRows, trainSplit, valSplit]
  );

  const visibleFaqs = useMemo(
    () => (filter === "all" ? faqs : faqs.filter((f) => f.priority === filter)),
    [faqs, filter]
  );

  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const f of faqs) {
      initial[f.id] = f.priority === "P1";
    }
    return initial;
  });

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const f of visibleFaqs) next[f.id] = true;
    setOpenIds((prev) => ({ ...prev, ...next }));
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    for (const f of visibleFaqs) next[f.id] = false;
    setOpenIds((prev) => ({ ...prev, ...next }));
  };

  return (
    <div className="page-container page-enter">
      {/* Header */}
      <section style={{ marginBottom: "var(--space-6)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          PRIORITY VIVA PREP · WHAT · WHY · HOW
        </p>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.85rem, 3.5vw, 2.6rem)", margin: "0.4rem 0 0.65rem 0" }}>
          Viva FAQs (Priority Order)
        </h1>
        <p style={{ fontSize: "var(--text-base)", color: "var(--ink-muted)", maxWidth: "60ch", margin: 0 }}>
          Short, direct 1–2 sentence answers arranged from highest viva priority (What &amp; Why) to implementation
          details (How &amp; Architecture). Hover any <span className="mono-tabular">spec</span> badge for exact numbers.
        </p>
      </section>

      {/* Priority Filter Pills + Expand/Collapse Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "var(--space-5)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
          {PRIORITY_FILTERS.map((pf) => {
            const active = filter === pf.key;
            return (
              <button
                key={pf.key}
                type="button"
                onClick={() => setFilter(pf.key)}
                className="mono-tabular btn-tactile"
                style={{
                  padding: "0.38rem 0.78rem",
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  backgroundColor: active ? "var(--accent)" : "var(--bg-elevated)",
                  color: active ? "#fff" : "var(--ink)",
                  cursor: "pointer",
                }}
              >
                {pf.label}
              </button>
            );
          })}
        </div>

        <div className="no-print" style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={expandAll}
            className="mono-tabular"
            style={{
              padding: "0.35rem 0.65rem",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="mono-tabular"
            style={{
              padding: "0.35rem 0.65rem",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Collapse All
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="mono-tabular"
            style={{
              padding: "0.35rem 0.7rem",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--accent)",
              backgroundColor: "var(--accent)",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Minimal FAQ Accordion List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
        {visibleFaqs.map((item) => {
          const isOpen = !!openIds[item.id];
          return (
            <article
              key={item.id}
              style={{
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                overflow: "hidden",
              }}
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "var(--space-4) var(--space-5)",
                  backgroundColor: "transparent",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1rem",
                  color: "var(--ink)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <span
                    className="mono-tabular"
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      padding: "0.18rem 0.45rem",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: item.priority === "P1" ? "var(--accent)" : "var(--bg-sunken)",
                      color: item.priority === "P1" ? "#fff" : "var(--accent)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {item.priority}
                  </span>
                  <span style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-base)", fontWeight: 600 }}>
                    {item.question}
                  </span>
                </div>
                <span className="mono-tabular" style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)", flexShrink: 0 }}>
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              {isOpen && (
                <div
                  style={{
                    padding: "0 var(--space-5) var(--space-4) var(--space-5)",
                    borderTop: "1px solid var(--border)",
                    paddingTop: "var(--space-3)",
                  }}
                >
                  <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink)", lineHeight: 1.6 }}>
                    {item.answer}{" "}
                    <TechPopover label="spec" title={item.techTitle}>
                      {item.techLines.map((line) => (
                        <div key={line}>• {line}</div>
                      ))}
                    </TechPopover>
                  </p>
                  {item.linkHref && (
                    <div style={{ marginTop: "0.55rem" }}>
                      <Link
                        href={item.linkHref}
                        className="mono-tabular"
                        style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}
                      >
                        See evidence in {item.linkLabel} →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
