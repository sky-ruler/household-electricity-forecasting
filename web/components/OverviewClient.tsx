"use client";

import React from "react";
import Link from "next/link";
import type { MetaData } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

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
  return (
    <div className="page-container page-enter">
      {/* Spacious Hero Thesis */}
      <section data-section="overview-hero" style={{ marginBottom: "clamp(3rem, 6vw, 4.5rem)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          {meta.group} · Household Electricity Forecasting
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
              padding: "0.65rem 1.2rem",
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
          <span style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Hover or click any <span className="mono-tabular" style={{ borderBottom: "1px dashed var(--border)" }}>spec</span> tag for exact numbers.
          </span>
        </div>

        {/* 3-Step Visual Pipeline Diagram */}
        <div
          style={{
            marginTop: "var(--space-6)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "var(--space-3)",
            alignItems: "center",
          }}
        >
          <div style={{ padding: "0.6rem 0.8rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)", fontWeight: 600 }}>STEP 1</div>
            <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>4 Years of Meter Data</div>
            <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>70/15/15 chronological split + 71 outages safely handled</div>
          </div>
          <div style={{ padding: "0.6rem 0.8rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)", fontWeight: 600 }}>STEP 2</div>
            <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>Leakage Audit (0.999 → 0.61)</div>
            <div style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>Strip same-hour current; train 5 models on 23 past/time clues</div>
          </div>
          <div style={{ padding: "0.6rem 0.8rem", backgroundColor: "var(--accent)", color: "#fff", borderRadius: "var(--radius-sm)" }}>
            <div className="mono-tabular" style={{ fontSize: "0.7rem", opacity: 0.9, fontWeight: 600 }}>STEP 3</div>
            <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>Live 1h-Ahead Forecast</div>
            <div style={{ fontSize: "0.72rem", opacity: 0.92 }}>HistGradientBoosting wins at {meta.winner_test_rmse.toFixed(2)} kW RMSE</div>
          </div>
        </div>
      </section>

      {/* 3 Spacious Summary Metrics in Plain English + TechPopover */}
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
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Honest 1-Hour Forecast
            <TechPopover label="spec" title="Exact Test R² & Adjusted R²">
              <div>R² = {meta.winner_test_r2.toFixed(6)}</div>
              <div>Adjusted R² = {meta.winner_test_adj_r2.toFixed(6)}</div>
              <div>Model: {meta.winner_model}</div>
              <div>Predictors: {meta.num_features} (F4_all_23_features)</div>
            </TechPopover>
          </div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0", color: "var(--accent)" }}>
            {meta.winner_test_r2.toFixed(2)} R²
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Explains {(meta.winner_test_r2 * 100).toFixed(1)}% of next-hour usage using past &amp; time clues only.
          </p>
        </div>

        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Typical Error
            <TechPopover label="spec" title="Exact Test Error Metrics">
              <div>RMSE = {meta.winner_test_rmse.toFixed(6)} kW</div>
              <div>MAE = {meta.winner_test_mae.toFixed(6)} kW</div>
              <div>Target: {meta.target}</div>
            </TechPopover>
          </div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0" }}>
            {meta.winner_test_rmse.toFixed(2)}
            <span className="unit">kW (RMSE)</span>
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Average miss is ±{meta.winner_test_mae.toFixed(2)} kW across 4,558 unseen test hours.
          </p>
        </div>

        <div
          style={{
            padding: "var(--space-6)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Raw Meter Readings
            <TechPopover label="spec" title="Dataset Audit Summary">
              <div>Dataset: {meta.dataset}</div>
              <div>Rows: {meta.raw_rows.toLocaleString("en-US")} × {meta.raw_columns} cols</div>
              <div>Missing &apos;?&apos;: {meta.missing_rows.toLocaleString("en-US")} ({meta.missing_pct}%) across {meta.outage_blocks} outage blocks</div>
              <div>Range: {meta.raw_start} → {meta.raw_end}</div>
            </TechPopover>
          </div>
          <div className="meter-readout" style={{ fontSize: "var(--text-2xl)", fontWeight: 700, margin: "0.35rem 0" }}>
            {meta.raw_rows.toLocaleString("en-US")}
            <span className="unit">rows</span>
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Chronologically split 70/15/15 from Dec 2006 to Nov 2010 with {meta.outage_blocks} outages handled safely.
          </p>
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
