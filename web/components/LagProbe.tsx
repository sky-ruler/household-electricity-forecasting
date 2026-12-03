"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { OutagesData } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface LagProbeProps {
  outages: OutagesData;
}

function parseUtcMs(s: string): number {
  return new Date(s.replace(" ", "T") + "Z").getTime();
}

function formatUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19).replace("T", " ");
}

export function LagProbe({ outages }: LagProbeProps) {
  const [targetMs, setTargetMs] = useState<number>(() =>
    parseUtcMs(outages.demo_breaks.lag_24h_blind.target_datetime)
  );

  const blocksMs = useMemo(
    () =>
      outages.blocks.map((b) => ({
        ...b,
        startMs: parseUtcMs(b.start),
        endMs: parseUtcMs(b.end),
      })),
    [outages.blocks]
  );

  const isBlindHour = useCallback(
    (hourMs: number) => {
      // An hour [hourMs, hourMs + 3600s) is a blind spot if an outage covers >= 31 mins of it
      const hourEnd = hourMs + 3600 * 1000;
      for (const b of blocksMs) {
        const overlap = Math.min(hourEnd, b.endMs) - Math.max(hourMs, b.startMs);
        if (overlap >= 30 * 60 * 1000) return true;
      }
      return false;
    },
    [blocksMs]
  );

  const probe = useMemo(() => {
    const H = 3600 * 1000;
    const tTarget = targetMs;
    const tLag1 = targetMs - 1 * H;
    const tLag24 = targetMs - 24 * H;
    const tLag168 = targetMs - 168 * H;

    const targetBlind = isBlindHour(tTarget);
    const lag1Blind = isBlindHour(tLag1);
    const lag24Blind = isBlindHour(tLag24);
    const lag168Blind = isBlindHour(tLag168);

    const rowKept = !targetBlind && !lag1Blind && !lag24Blind && !lag168Blind;

    return {
      tTarget,
      lags: [
        { id: "lag_1h", label: "-1h (t)", ms: tLag1, blind: lag1Blind, xPct: 82 },
        { id: "lag_24h", label: "-24h", ms: tLag24, blind: lag24Blind, xPct: 52 },
        { id: "lag_168h", label: "-168h (7d)", ms: tLag168, blind: lag168Blind, xPct: 12 },
      ],
      targetBlind,
      rowKept,
    };
  }, [targetMs, isBlindHour]);

  const jumpToNextBlindSpot = useCallback(() => {
    const sorted = [...blocksMs].sort((a, b) => a.startMs - b.startMs);
    const next = sorted.find((b) => b.endMs > targetMs) ?? sorted[0];
    if (next) {
      // Land 24h after outage start so lag_24h hits the blind spot
      const roundedHour = Math.ceil(next.startMs / 3600000) * 3600000 + 24 * 3600000;
      setTargetMs(roundedHour);
    }
  }, [blocksMs, targetMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const isPresent = document.documentElement.getAttribute("data-present") === "true";
      if (isPresent) return; // Don't steal arrows from Present Mode

      const H = 3600 * 1000;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setTargetMs((m) => m + (e.shiftKey ? 24 * H : H));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setTargetMs((m) => m - (e.shiftKey ? 24 * H : H));
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        jumpToNextBlindSpot();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jumpToNextBlindSpot]);

  return (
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
          flexWrap: "wrap",
          gap: "var(--space-2)",
          marginBottom: "var(--space-3)",
        }}
      >
        <div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--accent)", fontWeight: 600 }}>
            1-Hour, 24-Hour &amp; 7-Day Lookback Check
            <TechPopover label="policy" title="Gap-Safe Row Policy">
              <div>Source: {outages.row_policy.source}</div>
              <div>Rule: {outages.row_policy.code_rule}</div>
              <div>{outages.row_policy.description}</div>
              <div>24h break demo: {outages.demo_breaks.lag_24h_blind.target_datetime}</div>
              <div>7d break demo: {outages.demo_breaks.lag_168h_blind.target_datetime}</div>
            </TechPopover>
          </div>
          <div className="mono-tabular" style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>
            Checking hour: {formatUtc(probe.tTarget)}
          </div>
          <p style={{ margin: "0.25rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            If any lookback (1h, 24h, or 7 days ago) lands in a blackout, we drop that row instead of jumping across the gap.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setTargetMs(parseUtcMs(outages.demo_breaks.lag_24h_blind.target_datetime))}
            className="mono-tabular"
            style={{
              padding: "0.25rem 0.55rem",
              fontSize: "0.72rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Preset: -24h blind
          </button>
          <button
            type="button"
            onClick={() => setTargetMs(parseUtcMs(outages.demo_breaks.lag_168h_blind.target_datetime))}
            className="mono-tabular"
            style={{
              padding: "0.25rem 0.55rem",
              fontSize: "0.72rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Preset: -168h blind
          </button>
          <button
            type="button"
            onClick={() => setTargetMs(parseUtcMs("2010-05-05 18:00:00"))}
            className="mono-tabular"
            style={{
              padding: "0.25rem 0.55rem",
              fontSize: "0.72rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Preset: Clean hour
          </button>
          <button
            type="button"
            onClick={jumpToNextBlindSpot}
            className="mono-tabular"
            style={{
              padding: "0.25rem 0.55rem",
              fontSize: "0.72rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg-sunken)",
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            Next outage (N)
          </button>
        </div>
      </div>

      {/* Responsive SVG span arcs for -168h, -24h, -1h -> Target */}
      <svg viewBox="0 0 640 120" style={{ width: "100%", height: "auto" }}>
        <line x1="40" y1="88" x2="600" y2="88" stroke="var(--border)" strokeWidth="2" />
        {/* Target node */}
        <circle cx="580" cy="88" r="6" fill={probe.targetBlind ? "var(--accent)" : "var(--ink)"} />
        <text x="580" y="108" textAnchor="middle" fontSize="10" fill="var(--ink)" className="mono-tabular">
          Target
        </text>

        {probe.lags.map((lg, idx) => {
          const xStart = 40 + (lg.xPct / 100) * 540;
          const arcHeight = 22 + (2 - idx) * 20;
          const midX = (xStart + 580) / 2;
          const path = `M ${xStart} 88 Q ${midX} ${88 - arcHeight} 580 88`;
          return (
            <g key={lg.id}>
              <path
                d={path}
                fill="none"
                stroke={lg.blind ? "var(--accent)" : "var(--accent-cool)"}
                strokeWidth={lg.blind ? "2.2" : "1.6"}
                strokeDasharray={lg.blind ? "5 4" : undefined}
              />
              <circle cx={xStart} cy="88" r="5" fill={lg.blind ? "var(--accent)" : "var(--accent-cool)"} />
              <text
                x={xStart}
                y="108"
                textAnchor="middle"
                fontSize="10"
                fill={lg.blind ? "var(--accent)" : "var(--ink-muted)"}
                className="mono-tabular"
              >
                {lg.label} {lg.blind ? "(BLIND)" : "(OK)"}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Row policy status */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "var(--space-2)",
          marginTop: "var(--space-2)",
          paddingTop: "var(--space-2)",
          borderTop: "1px solid var(--border)",
          fontSize: "var(--text-xs)",
        }}
      >
        <span className="mono-tabular" style={{ color: probe.rowKept ? "var(--accent-ok)" : "var(--accent)" }}>
          {probe.rowKept
            ? "ROW KEPT · all lag windows land on valid hours"
            : "ROW DROPPED · at least one lag/target lands in a blind spot"}
        </span>
        <span className="mono-tabular" style={{ color: "var(--ink-muted)" }}>
          Policy ({outages.row_policy.source}): <code>{outages.row_policy.code_rule}</code>
        </span>
      </div>
    </div>
  );
}
