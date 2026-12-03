"use client";

import React, { useState } from "react";
import type { GalleryItem, LeakageData, MetaData, OutagesData, SplitRow, VivaItem } from "@/lib/data/schemas";
import { CopyVivaSummary } from "./CopyVivaSummary";
import { ProofOfWork } from "./ProofOfWork";

interface VivaWorkspaceProps {
  viva: VivaItem[];
  meta: MetaData;
  leakage: LeakageData;
  outages: OutagesData;
  splits: SplitRow[];
  gallery: GalleryItem[];
}

export function VivaWorkspace({ viva, meta, leakage, outages, splits, gallery }: VivaWorkspaceProps) {
  const [tab, setTab] = useState<"qa" | "proof">("qa");

  return (
    <div>
      <div
        style={{
          marginBottom: "var(--space-6)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "var(--space-4)",
        }}
      >
        <div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-2xl)", margin: "0 0 0.35rem 0" }}>
            Viva Q&amp;A &amp; Proof of Work
          </h1>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>
            Group G.N-9 · Plain-language answers and live reproducible artifact checks. Press <kbd>/</kbd> anywhere to search.
          </p>
        </div>

        <CopyVivaSummary meta={meta} leakage={leakage} />
      </div>

      {/* 2 Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Viva Workspace Tabs"
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)",
          overflow: "hidden",
          backgroundColor: "var(--bg-elevated)",
          marginBottom: "var(--space-6)",
        }}
      >
        {(
          [
            { id: "qa", label: `1 · Viva Q&A (${viva.length} Questions)` },
            { id: "proof", label: "2 · Proof of Work & Live Audit" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className="mono-tabular"
              style={{
                padding: "0.48rem 0.85rem",
                border: "none",
                borderRight: "1px solid var(--border)",
                backgroundColor: active ? "var(--accent)" : "transparent",
                color: active ? "#fff" : "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
                fontWeight: active ? 600 : 400,
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "qa" && (
        <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          {viva.map((item) => (
            <article
              key={item.id}
              style={{
                padding: "var(--space-4)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)" }}>
                Q{item.id} · {item.topic}
              </div>
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: "0.3rem 0" }}>
                {item.q}
              </h2>
              <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>{item.a}</p>
            </article>
          ))}
        </div>
      )}

      {tab === "proof" && (
        <ProofOfWork meta={meta} outages={outages} splits={splits} gallery={gallery} />
      )}
    </div>
  );
}
