"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { MetaData } from "@/lib/data/schemas";

interface OverviewClientProps {
  meta: MetaData;
}

const ROUTE_CARDS = [
  {
    href: "/leakage",
    eyebrow: "01 · Why Honesty Matters",
    title: "Leakage Proof & The Honest R²",
    summary:
      "See how including same-hour electric current creates a fake 99.9% score via Ohm's law—and how removing it reveals real forecasting.",
  },
  {
    href: "/data",
    eyebrow: "02 · Clean Foundation",
    title: "Data Audit, Outages & Split-First",
    summary:
      "Explore 4 years of 1-minute readings, 71 real meter outages, and our chronological 70/15/15 split with gap-safe hourly lags.",
  },
  {
    href: "/models",
    eyebrow: "03 · Fair Comparison",
    title: "120 Validation Runs & Test Leaderboard",
    summary:
      "Compare Linear Regression, Ridge, Decision Trees, Random Forest, and HistGradientBoosting—and see unpruned trees overfit.",
  },
  {
    href: "/forecast",
    eyebrow: "04 · Live & Viva Ready",
    title: "Interactive Forecast Lab & Viva Q&A",
    summary:
      "Inspect 4,558 unseen test hours, test your own guess against the model, browse all 6 required figures, and search 12 Viva Q&As.",
  },
];

export function OverviewClient({ meta }: OverviewClientProps) {
  const [showTechnical, setShowTechnical] = useState(false);

  return (
    <div className="page-container page-enter">
      {/* Spacious Hero Thesis */}
      <section data-section="overview-hero" style={{ marginBottom: "clamp(3rem, 6vw, 4.5rem)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          {meta.group} · {meta.dataset}
        </p>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
            lineHeight: 1.12,
            margin: "0.6rem 0 1rem 0",
            maxWidth: "18ch",
          }}
        >
          Predicting Next-Hour Household Electricity—Without Cheating
        </h1>
        <p style={{ fontSize: "var(--text-lg)", color: "var(--ink-muted)", maxWidth: "56ch", margin: 0 }}>
          We trained five machine learning models on nearly four years of 1-minute household meter readings to forecast
          electricity usage one hour ahead, strictly preventing future data leakage.
        </p>

        <div style={{ marginTop: "var(--space-6)", display: "flex", gap: "var(--space-3)", flexWrap: "wrap", alignItems: "center" }}>
          <Link
            href="/leakage"
            style={{
              padding: "0.65rem 1.15rem",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--accent)",
              color: "#fff",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "var(--text-sm)",
            }}
          >
            Start Guided Tour →
          </Link>
          <button
            type="button"
            onClick={() => setShowTechnical((v) => !v)}
            className="mono-tabular"
            style={{
              padding: "0.65rem 1rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
            }}
          >
            {showTechnical ? "Hide exact 6-decimal details" : "Show exact 6-decimal & technical details"}
          </button>
        </div>
      </section>

      {/* 3 Spacious Summary Metrics */}
      <section
        data-section="overview-metrics"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "var(--space-6)",
          marginBottom: "clamp(3rem, 6vw, 4.5rem)",
        }}
      >
        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Forecast Accuracy (Unseen Test)</div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0", color: "var(--accent)" }}>
            {(meta.winner_test_r2 * 100).toFixed(1)}%
            <span className="unit">variance explained</span>
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Honest 1-hour-ahead prediction using {meta.num_features} past &amp; calendar features.
          </p>
          {showTechnical && (
            <div className="mono-tabular" style={{ marginTop: "0.6rem", fontSize: "0.72rem", color: "var(--ink)" }}>
              R² = {meta.winner_test_r2.toFixed(6)} · Adj R² = {meta.winner_test_adj_r2.toFixed(6)}
            </div>
          )}
        </div>

        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Typical Hourly Error</div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0" }}>
            ±{meta.winner_test_mae.toFixed(2)}
            <span className="unit">kW (MAE)</span>
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Best model: HistGradientBoosting, outperforming Random Forest &amp; Linear models.
          </p>
          {showTechnical && (
            <div className="mono-tabular" style={{ marginTop: "0.6rem", fontSize: "0.72rem", color: "var(--ink)" }}>
              MAE = {meta.winner_test_mae.toFixed(6)} kW · RMSE = {meta.winner_test_rmse.toFixed(6)} kW
            </div>
          )}
        </div>

        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Dataset Span</div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0" }}>
            {meta.raw_rows.toLocaleString("en-US")}
            <span className="unit">minute rows</span>
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Chronologically split 70/15/15 from Dec 2006 to Nov 2010 with {meta.outage_blocks} outages handled safely.
          </p>
          {showTechnical && (
            <div className="mono-tabular" style={{ marginTop: "0.6rem", fontSize: "0.72rem", color: "var(--ink)" }}>
              {meta.raw_rows.toLocaleString("en-US")} rows · {meta.missing_rows.toLocaleString("en-US")} &apos;?&apos; ({meta.missing_pct}%) · {meta.val_runs_count} val runs
            </div>
          )}
        </div>
      </section>

      {/* 4 Large Interactive Route Cards */}
      <section data-section="overview-routes">
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", marginBottom: "var(--space-4)" }}>
          Explore the Project
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "var(--space-6)",
          }}
        >
          {ROUTE_CARDS.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="card-interactive"
              style={{
                textDecoration: "none",
                color: "var(--ink)",
                padding: "var(--space-6)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "var(--space-3)",
              }}
            >
              <div>
                <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)" }}>
                  {card.eyebrow}
                </div>
                <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: "0.4rem 0" }}>
                  {card.title}
                </h3>
                <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>{card.summary}</p>
              </div>
              <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-cool)", fontWeight: 600 }}>
                Open {card.href} →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
