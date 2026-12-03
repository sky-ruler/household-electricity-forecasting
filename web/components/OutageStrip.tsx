"use client";

import React, { useMemo } from "react";
import type { OutagesData, SplitRow } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface OutageStripProps {
  outages: OutagesData;
  splits: SplitRow[];
  rawStart: string;
  rawEnd: string;
}

export function OutageStrip({ outages, splits, rawStart, rawEnd }: OutageStripProps) {
  const timeline = useMemo(() => {
    const t0 = new Date(rawStart.replace(" ", "T")).getTime();
    const t1 = new Date(rawEnd.replace(" ", "T")).getTime();
    const span = Math.max(1, t1 - t0);

    const blocks = outages.blocks.map((b) => {
      const s = new Date(b.start.replace(" ", "T")).getTime();
      const e = new Date(b.end.replace(" ", "T")).getTime();
      const leftPct = ((s - t0) / span) * 100;
      const widthPct = Math.max(0.25, ((e - s) / span) * 100);
      return { ...b, leftPct, widthPct };
    });

    const splitCounts = splits.map((sp) => {
      const spStart = new Date(sp.raw_start.replace(" ", "T")).getTime();
      const spEnd = new Date(sp.raw_end.replace(" ", "T")).getTime();
      const count = outages.blocks.filter((b) => {
        const bs = new Date(b.start.replace(" ", "T")).getTime();
        return bs >= spStart && bs <= spEnd;
      }).length;
      return {
        split: sp.split,
        count,
        leftPct: ((spStart - t0) / span) * 100,
        widthPct: ((spEnd - spStart) / span) * 100,
      };
    });

    return { blocks, splitCounts };
  }, [outages, splits, rawStart, rawEnd]);

  const missingPct =
    outages.total_missing_minutes > 0
      ? ((outages.total_missing_minutes / splits.reduce((acc, s) => acc + s.raw_rows, 0)) * 100).toFixed(4)
      : "0.0000";

  return (
    <div
      style={{
        padding: "var(--space-4)",
        backgroundColor: "var(--bg-elevated)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
      }}
    >
      <p style={{ margin: "0 0 0.5rem 0", fontSize: "var(--text-sm)", fontWeight: 500 }}>
        Only ~1.3% of minutes are missing, but they happen in 71 real power-meter blackouts (up to 5 days long)—so we never guess across them.
      </p>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.5rem",
          fontSize: "var(--text-xs)",
          color: "var(--ink-muted)",
          marginBottom: "var(--space-2)",
        }}
      >
        <span>
          Outage Timeline ({outages.total_blocks} gaps)
          <TechPopover label="spec" title="Exact Missing-Value Audit">
            <div>Missing minutes: {outages.total_missing_minutes.toLocaleString("en-US")} ({missingPct}%)</div>
            <div>Longest gap: {outages.blocks[0]?.start} → {outages.blocks[0]?.end} ({outages.blocks[0]?.hours} hrs)</div>
            <div>Resampling rule: requires ≥ 30 valid mins/hr (min_count=30)</div>
          </TechPopover>
        </span>
        <span className="mono-tabular">~{Number(missingPct).toFixed(1)}% missing</span>
      </div>

      {/* Neutral hatched barcode strip across full 2006–2010 timeline */}
      <div
        style={{
          position: "relative",
          height: "38px",
          backgroundColor: "var(--bg-sunken)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)",
          overflow: "hidden",
        }}
      >
        {timeline.blocks.map((b) => (
          <div
            key={b.rank}
            title={`#${b.rank}: ${b.start} → ${b.end} (${b.minutes.toLocaleString()} mins / ${b.hours} hrs)`}
            style={{
              position: "absolute",
              left: `${b.leftPct}%`,
              width: `${b.widthPct}%`,
              top: 0,
              bottom: 0,
              background:
                "repeating-linear-gradient(-45deg, var(--ink-muted), var(--ink-muted) 2px, transparent 2px, transparent 5px)",
              opacity: 0.72,
            }}
          />
        ))}
      </div>

      {/* True-scale sliver & per-split outage counts */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "var(--space-3)",
          marginTop: "var(--space-3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: "1 1 220px" }}>
          <span className="mono-tabular" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
            True-scale missing sliver:
          </span>
          <div
            style={{
              flex: 1,
              maxWidth: "160px",
              height: "8px",
              backgroundColor: "var(--bg-sunken)",
              border: "1px solid var(--border)",
              borderRadius: "2px",
              overflow: "hidden",
            }}
          >
            <div style={{ width: `${missingPct}%`, minWidth: "3px", height: "100%", backgroundColor: "var(--ink-muted)" }} />
          </div>
          <span className="mono-tabular" style={{ fontSize: "0.72rem" }}>{missingPct}%</span>
        </div>

        <div
          className="mono-tabular"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.4rem 0.75rem",
            fontSize: "0.75rem",
            color: "var(--ink-muted)",
          }}
        >
          {timeline.splitCounts.map((sc, idx) => (
            <React.Fragment key={sc.split}>
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>
                {sc.split}: <strong style={{ color: "var(--ink)" }}>{sc.count}</strong> blocks
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
