"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import type { FeatureInfo, ForecastPoint, SameHourSummary } from "@/lib/data/schemas";
import { TechPopover } from "./TechPopover";

interface ForecastLabProps {
  forecast: ForecastPoint[];
  features: FeatureInfo[];
  sameHour: SameHourSummary;
}

type ForecastTab = "timeline" | "simulator" | "compare";
type WindowPreset = "all" | "last7" | "typical" | "largest_error";
type ApiStatus = "waking" | "live" | "cached";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ForecastLab({ forecast, features, sameHour }: ForecastLabProps) {
  const chartWrapRef = useRef<HTMLDivElement | null>(null);
  const uplotRef = useRef<uPlot | null>(null);

  const [tab, setTab] = useState<ForecastTab>("timeline");
  const [preset, setPreset] = useState<WindowPreset>("last7");
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, forecast.length - 24));
  const [sameHourIdx, setSameHourIdx] = useState<number>(Math.max(0, sameHour.samples.length - 1));
  const [sameHourLivePred, setSameHourLivePred] = useState<number | null>(null);
  const [userGuess, setUserGuess] = useState<string>("");
  const [revealed, setRevealed] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("waking");
  const [livePred, setLivePred] = useState<number | null>(null);
  const [themeTick, setThemeTick] = useState<number>(0);
  const [editedFeatures, setEditedFeatures] = useState<Record<string, number>>({});
  const [chartReady, setChartReady] = useState<boolean>(false);
  const [signalPulse, setSignalPulse] = useState<boolean>(false);
  const [readoutTick, setReadoutTick] = useState<number>(0);

  const triggerSignalPulse = () => {
    setSignalPulse(true);
    setReadoutTick((t) => t + 1);
    window.setTimeout(() => setSignalPulse(false), 280);
  };

  // What-If Next-Hour Estimator state
  const initPt = forecast[Math.max(0, forecast.length - 24)] ?? forecast[0];
  const [whatIfLag1, setWhatIfLag1] = useState<number>(initPt?.features["lag_1h"] ?? 1.0);
  const [whatIfLag24, setWhatIfLag24] = useState<number>(initPt?.features["lag_24h"] ?? 1.0);
  const [whatIfHour, setWhatIfHour] = useState<number>(Math.round(initPt?.features["hour"] ?? 18));
  const [whatIfDow, setWhatIfDow] = useState<number>(Math.round(initPt?.features["day_of_week"] ?? 0));

  // Compare Two Hours state
  const comparePresets = useMemo(() => {
    let calmIdx = 0;
    let calmMin = Infinity;
    let peakIdx = 0;
    let peakMax = -1;
    forecast.forEach((p, idx) => {
      const hr = Math.round(p.features["hour"] ?? 0);
      if (hr >= 1 && hr <= 5 && p.actual < calmMin) {
        calmMin = p.actual;
        calmIdx = idx;
      }
      if (hr >= 18 && hr <= 22 && p.actual > peakMax) {
        peakMax = p.actual;
        peakIdx = idx;
      }
    });
    return { calmIdx, peakIdx };
  }, [forecast]);

  const [compareIdxA, setCompareIdxA] = useState<number>(comparePresets.calmIdx);
  const [compareIdxB, setCompareIdxB] = useState<number>(comparePresets.peakIdx);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  // Ping /health on load with 2.5s timeout
  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2500);

    fetch(`${apiBase}/health`, { signal: ctrl.signal })
      .then((res) => {
        if (active) setApiStatus(res.ok ? "live" : "cached");
      })
      .catch(() => {
        if (active) setApiStatus("cached");
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      active = false;
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [apiBase]);

  // Watch data-theme changes so uPlot redraws with updated CSS variables
  useEffect(() => {
    const obs = new MutationObserver(() => setThemeTick((t) => t + 1));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const windowSlice = useMemo(() => {
    const n = forecast.length;
    if (n === 0) return { start: 0, end: 0 };
    if (preset === "all") return { start: 0, end: n };
    if (preset === "last7") return { start: Math.max(0, n - 168), end: n };
    if (preset === "typical") {
      const mid = Math.floor(n / 2);
      return { start: Math.max(0, mid - 84), end: Math.min(n, mid + 84) };
    }
    let bestStart = 0;
    let bestSum = -1;
    let runSum = 0;
    const win = Math.min(168, n);
    for (let i = 0; i < n; i++) {
      runSum += Math.abs(forecast[i].actual - forecast[i].hgb_pred);
      if (i >= win) runSum -= Math.abs(forecast[i - win].actual - forecast[i - win].hgb_pred);
      if (i >= win - 1 && runSum > bestSum) {
        bestSum = runSum;
        bestStart = i - win + 1;
      }
    }
    return { start: bestStart, end: Math.min(n, bestStart + win) };
  }, [forecast, preset]);

  const visiblePoints = useMemo(
    () => forecast.slice(windowSlice.start, windowSlice.end),
    [forecast, windowSlice]
  );

  // Render uPlot chart only when Timeline tab is active
  useEffect(() => {
    if (tab !== "timeline") return;
    const el = chartWrapRef.current;
    if (!el || visiblePoints.length === 0) return;

    const styles = getComputedStyle(document.documentElement);
    const ink = styles.getPropertyValue("--ink").trim() || "#1D1B18";
    const muted = styles.getPropertyValue("--ink-muted").trim() || "#5C574E";
    const accent = styles.getPropertyValue("--accent").trim() || "#B84A27";
    const border = styles.getPropertyValue("--border").trim() || "#D6CFC0";

    const xs = visiblePoints.map((p) => new Date(p.target_datetime.replace(" ", "T") + "Z").getTime() / 1000);
    const actuals = visiblePoints.map((p) => p.actual);
    const preds = visiblePoints.map((p) => p.hgb_pred);

    const buildPlot = () => {
      try {
        setChartReady(false);
        if (uplotRef.current) {
          uplotRef.current.destroy();
          uplotRef.current = null;
        }
        const width = Math.max(280, el.clientWidth || 280);
        const opts: uPlot.Options = {
          width,
          height: 240,
          scales: { x: { time: true }, y: { auto: true } },
          axes: [
            { stroke: muted, grid: { stroke: border, width: 1 } },
            { stroke: muted, grid: { stroke: border, width: 1 }, label: "kW" },
          ],
          series: [
            {},
            { label: "Actual (kW)", stroke: ink, width: 1.4 },
            { label: "HGB Pred (kW)", stroke: accent, width: 1.7 },
          ],
        };
        uplotRef.current = new uPlot(opts, [xs, actuals, preds], el);
        setChartReady(true);
      } catch {
        setChartReady(true);
      }
    };

    buildPlot();
    const ro = new ResizeObserver(() => {
      try {
        if (uplotRef.current && el.clientWidth > 0) {
          uplotRef.current.setSize({ width: el.clientWidth, height: 240 });
        }
      } catch {
        // Ignore resize race
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      if (uplotRef.current) {
        uplotRef.current.destroy();
        uplotRef.current = null;
      }
    };
  }, [tab, visiblePoints, themeTick]);

  // 7 x 24 weekday-by-hour error fingerprint
  const fingerprint = useMemo(() => {
    const sums = Array.from({ length: 7 }, () => Array(24).fill(0));
    const counts = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (const p of forecast) {
      const dow = Math.round(p.features["day_of_week"] ?? 0);
      const hr = Math.round(p.features["hour"] ?? 0);
      if (dow >= 0 && dow < 7 && hr >= 0 && hr < 24) {
        sums[dow][hr] += Math.abs(p.actual - p.hgb_pred);
        counts[dow][hr] += 1;
      }
    }
    let maxMean = 0.01;
    const grid = sums.map((row, d) =>
      row.map((s, h) => {
        const val = counts[d][h] > 0 ? s / counts[d][h] : 0;
        if (val > maxMean) maxMean = val;
        return val;
      })
    );
    return { grid, maxMean };
  }, [forecast]);

  const activePoint = forecast[selectedIdx] ?? forecast[0];

  const handleSelectPoint = (idx: number) => {
    setSelectedIdx(idx);
    setRevealed(false);
    setLivePred(null);
    const pt = forecast[idx];
    setEditedFeatures(pt?.features ?? {});
    if (pt) {
      setWhatIfLag1(pt.features["lag_1h"] ?? 1.0);
      setWhatIfLag24(pt.features["lag_24h"] ?? 1.0);
      setWhatIfHour(Math.round(pt.features["hour"] ?? 18));
      setWhatIfDow(Math.round(pt.features["day_of_week"] ?? 0));
    }
  };

  // Live instant What-If estimate (updates immediately as sliders move; also calls POST /predict when live)
  const [whatIfLivePred, setWhatIfLivePred] = useState<number | null>(null);
  useEffect(() => {
    if (apiStatus !== "live" || !activePoint) {
      setWhatIfLivePred(null);
      return;
    }
    const base = { ...activePoint.features };
    base["lag_1h"] = whatIfLag1;
    base["lag_24h"] = whatIfLag24;
    base["hour"] = whatIfHour;
    base["day_of_week"] = whatIfDow;
    base["is_weekend"] = whatIfDow >= 5 ? 1 : 0;
    base["hour_sin"] = Math.sin((2 * Math.PI * whatIfHour) / 24);
    base["hour_cos"] = Math.cos((2 * Math.PI * whatIfHour) / 24);
    base["dow_sin"] = Math.sin((2 * Math.PI * whatIfDow) / 7);
    base["dow_cos"] = Math.cos((2 * Math.PI * whatIfDow) / 7);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`${apiBase}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ features: base }),
        });
        if (res.ok) {
          const data = (await res.json()) as { prediction_kw?: number };
          if (typeof data.prediction_kw === "number") setWhatIfLivePred(data.prediction_kw);
        }
      } catch {
        setWhatIfLivePred(null);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [apiStatus, apiBase, activePoint, whatIfLag1, whatIfLag24, whatIfHour, whatIfDow]);

  const whatIfBaselinePred = useMemo(() => {
    const eveningBoost = whatIfHour >= 18 && whatIfHour <= 22 ? 0.25 : whatIfHour >= 1 && whatIfHour <= 5 ? -0.15 : 0;
    const weekendBoost = whatIfDow >= 5 ? 0.08 : 0;
    return Math.max(0.1, 0.72 * whatIfLag1 + 0.2 * whatIfLag24 + 0.08 + eveningBoost + weekendBoost);
  }, [whatIfLag1, whatIfLag24, whatIfHour, whatIfDow]);

  const handleRevealOrPredict = async () => {
    setRevealed(true);
    triggerSignalPulse();
    if (apiStatus === "live" && activePoint) {
      try {
        const payload = Object.keys(editedFeatures).length > 0 ? editedFeatures : activePoint.features;
        const res = await fetch(`${apiBase}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ features: payload }),
        });
        if (res.ok) {
          const data = (await res.json()) as { prediction_kw?: number };
          if (typeof data.prediction_kw === "number") setLivePred(data.prediction_kw);
        }
      } catch {
        setLivePred(null);
      }
    }
  };

  const shownPred = livePred ?? activePoint?.hgb_pred ?? 0;
  const shownError = activePoint ? Math.abs(activePoint.actual - shownPred) : 0;

  const stripBuckets = useMemo(() => {
    const pts = visiblePoints;
    const step = Math.max(1, Math.ceil(pts.length / 120));
    const out: { absErr: number; res: number }[] = [];
    for (let i = 0; i < pts.length; i += step) {
      const slice = pts.slice(i, i + step);
      const meanErr = slice.reduce((a, p) => a + Math.abs(p.actual - p.hgb_pred), 0) / slice.length;
      const meanRes = slice.reduce((a, p) => a + (p.actual - p.hgb_pred), 0) / slice.length;
      out.push({ absErr: meanErr, res: meanRes });
    }
    const maxErr = Math.max(...out.map((b) => b.absErr), 0.1);
    const maxRes = Math.max(...out.map((b) => Math.abs(b.res)), 0.1);
    return { out, maxErr, maxRes };
  }, [visiblePoints]);

  const usageInsights = useMemo(() => {
    const vals = forecast.map((p) => p.actual).sort((a, b) => a - b);
    const n = vals.length;
    const p33 = vals[Math.floor(n * 0.33)] ?? 0;
    const p66 = vals[Math.floor(n * 0.66)] ?? 0;
    const p95 = vals[Math.floor(n * 0.95)] ?? 0;

    let lowCount = 0;
    let modCount = 0;
    let highCount = 0;
    let peakCount = 0;
    const hourSums = Array(24).fill(0);
    const hourCounts = Array(24).fill(0);
    const dowSums = Array(7).fill(0);
    const dowCounts = Array(7).fill(0);
    let wdSum = 0;
    let wdCount = 0;
    let weSum = 0;
    let weCount = 0;

    for (const p of forecast) {
      if (p.actual < p33) lowCount += 1;
      else if (p.actual < p66) modCount += 1;
      else if (p.actual < p95) highCount += 1;
      else peakCount += 1;

      const hr = Math.round(p.features["hour"] ?? Number(p.target_datetime.slice(11, 13)));
      if (hr >= 0 && hr < 24) {
        hourSums[hr] += p.actual;
        hourCounts[hr] += 1;
      }

      const dow = Math.round(p.features["day_of_week"] ?? 0);
      if (dow >= 0 && dow < 7) {
        dowSums[dow] += p.actual;
        dowCounts[dow] += 1;
        if (dow >= 5) {
          weSum += p.actual;
          weCount += 1;
        } else {
          wdSum += p.actual;
          wdCount += 1;
        }
      }
    }

    let peakHour = 0;
    let peakHourAvg = -1;
    let quietHour = 0;
    let quietHourAvg = Infinity;
    for (let h = 0; h < 24; h += 1) {
      if (hourCounts[h] === 0) continue;
      const avg = hourSums[h] / hourCounts[h];
      if (avg > peakHourAvg) {
        peakHourAvg = avg;
        peakHour = h;
      }
      if (avg < quietHourAvg) {
        quietHourAvg = avg;
        quietHour = h;
      }
    }

    let busiestDow = 0;
    let busiestDowAvg = -1;
    let quietestDow = 0;
    let quietestDowAvg = Infinity;
    for (let d = 0; d < 7; d += 1) {
      if (dowCounts[d] === 0) continue;
      const avg = dowSums[d] / dowCounts[d];
      if (avg > busiestDowAvg) {
        busiestDowAvg = avg;
        busiestDow = d;
      }
      if (avg < quietestDowAvg) {
        quietestDowAvg = avg;
        quietestDow = d;
      }
    }

    return {
      n,
      p33,
      p66,
      p95,
      lowCount,
      modCount,
      highCount,
      peakCount,
      peakHour,
      peakHourAvg,
      quietHour,
      quietHourAvg: quietHourAvg === Infinity ? 0 : quietHourAvg,
      busiestDow,
      busiestDowAvg,
      quietestDow,
      quietestDowAvg: quietestDowAvg === Infinity ? 0 : quietestDowAvg,
      weekdayAvg: wdCount > 0 ? wdSum / wdCount : 0,
      weekendAvg: weCount > 0 ? weSum / weCount : 0,
    };
  }, [forecast]);

  const featureGroups = useMemo(() => {
    const map = new Map<string, FeatureInfo[]>();
    for (const f of features) {
      const arr = map.get(f.group) ?? [];
      arr.push(f);
      map.set(f.group, arr);
    }
    return Array.from(map.entries());
  }, [features]);

  return (
    <section data-section="forecast-lab" style={{ padding: "0 0 var(--space-8) 0" }}>
      {/* Top Visual Guide Banner */}
      <div
        style={{
          padding: "var(--space-4)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          marginBottom: "var(--space-4)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "var(--space-4)" }}>
          <div>
            <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
              LIVE DEMO STUDIO
              <TechPopover label="spec" title="Test Set & Model Metadata">
                <div>Model: HistGradientBoostingRegressor (23 features)</div>
                <div>Test hours: {forecast.length.toLocaleString("en-US")} (May–Nov 2010)</div>
                <div>Overall Test MAE = 0.305830 kW | RMSE = 0.444121 kW</div>
              </TechPopover>
            </p>
            <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.2rem 0" }}>
              Next-Hour Forecast Across 6 Months of Unseen Test Data
            </h1>
          </div>

          <span className="mono-tabular" style={{ fontSize: "0.75rem", color: apiStatus === "live" ? "var(--accent-ok)" : "var(--ink-muted)" }}>
            {apiStatus === "live" ? "● Live model" : apiStatus === "waking" ? "◐ Waking model…" : "○ Cached snapshot"}
          </span>
        </div>

        {/* Clean SVG Flow Illustration with live signal pulse */}
        <svg viewBox="0 0 680 56" style={{ width: "100%", maxWidth: "660px", height: "auto", marginTop: "0.6rem", display: "block" }}>
          <rect x="4" y="10" width="185" height="36" rx="4" fill="var(--bg-sunken)" stroke={signalPulse ? "var(--accent)" : "var(--border)"} />
          <text x="96" y="32" textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono-tabular">Past 23 Meter Signals</text>
          <line x1="189" y1="28" x2="232" y2="28" className="signal-line" stroke={signalPulse ? "var(--accent)" : "var(--accent-cool)"} strokeWidth={signalPulse ? "3.2" : "2"} />
          <rect x="232" y="10" width="215" height="36" rx="4" fill="var(--bg-sunken)" stroke={signalPulse ? "var(--accent)" : "var(--border)"} />
          <text x="339" y="32" textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono-tabular">HistGradientBoosting Model</text>
          <line x1="447" y1="28" x2="490" y2="28" className="signal-line" stroke={signalPulse ? "var(--accent)" : "var(--accent)"} strokeWidth={signalPulse ? "3.2" : "2"} />
          <rect x="490" y="10" width="185" height="36" rx="4" fill="var(--accent)" />
          <text x="582" y="32" textAnchor="middle" fontSize="11" fill="#fff" className="mono-tabular">Next-Hour kW Forecast</text>
        </svg>

        {/* 3 Workspace Tabs */}
        <div
          role="tablist"
          aria-label="Forecast Studio Tabs"
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            overflow: "hidden",
            backgroundColor: "var(--bg)",
            marginTop: "var(--space-3)",
          }}
        >
          {(
            [
              { id: "timeline", label: "1 · 6-Month Test Timeline" },
              { id: "simulator", label: "2 · Live Predictor & What-If" },
              { id: "compare", label: "3 · Compare Two Hours" },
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
      </div>

      {/* TAB 1: 6-Month Test Timeline + Day x Hour Heatmap */}
      {tab === "timeline" && (
        <div className="page-enter" style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
              <p style={{ margin: 0, fontSize: "var(--text-sm)", fontWeight: 500 }}>
                Explore how closely our locked model tracks real household electricity across weeks, spikes, and quiet nights.
              </p>
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                {(
                  [
                    { id: "last7", label: "Last 7 days" },
                    { id: "typical", label: "A typical week" },
                    { id: "largest_error", label: "Largest-error window" },
                    { id: "all", label: `All ${forecast.length.toLocaleString("en-US")} hrs` },
                  ] as { id: WindowPreset; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreset(p.id)}
                    className="mono-tabular btn-tactile"
                    style={{
                      padding: "0.32rem 0.6rem",
                      fontSize: "var(--text-xs)",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: preset === p.id ? "var(--accent)" : "var(--bg)",
                      color: preset === p.id ? "#fff" : "var(--ink)",
                      cursor: "pointer",
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {!chartReady && <div className="skeleton-shimmer" style={{ width: "100%", height: "240px", marginBottom: "0.5rem" }} />}
            <div ref={chartWrapRef} style={{ width: "100%" }} />

            <div style={{ marginTop: "var(--space-3)" }}>
              <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", marginBottom: "0.2rem" }}>
                |ERROR| HEAT STRIP (darker = larger hourly |Actual − Predicted|)
              </div>
              <div style={{ display: "flex", height: "12px", borderRadius: "2px", overflow: "hidden", border: "1px solid var(--border)" }}>
                {stripBuckets.out.map((b, i) => (
                  <div
                    key={i}
                    title={`|Error|: ${b.absErr.toFixed(3)} kW`}
                    style={{ flex: 1, backgroundColor: "var(--accent)", opacity: Math.max(0.08, b.absErr / stripBuckets.maxErr) }}
                  />
                ))}
              </div>
            </div>

            <div style={{ marginTop: "var(--space-2)" }}>
              <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", marginBottom: "0.2rem" }}>
                ZERO-CENTERED RESIDUAL STRIP (Actual − Predicted)
              </div>
              <svg viewBox="0 0 600 34" style={{ width: "100%", height: "34px", display: "block" }}>
                <line x1="0" y1="17" x2="600" y2="17" stroke="var(--border)" strokeWidth="1" />
                {stripBuckets.out.map((b, i) => {
                  const bw = 600 / stripBuckets.out.length;
                  const h = (Math.abs(b.res) / stripBuckets.maxRes) * 15;
                  const y = b.res >= 0 ? 17 - h : 17;
                  return (
                    <rect
                      key={i}
                      x={i * bw}
                      y={y}
                      width={Math.max(1, bw - 0.5)}
                      height={Math.max(1, h)}
                      fill={b.res >= 0 ? "var(--accent)" : "var(--accent-cool)"}
                      opacity="0.8"
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Day x Hour Heatmap directly below the chart */}
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: "0.25rem" }}>
              When Errors Happen Most (Day × Hour)
              <TechPopover label="spec" title="Error Heatmap Calculation">
                <div>Computed at runtime across all {forecast.length.toLocaleString("en-US")} test hours</div>
                <div>Peak cell mean |error| = {fingerprint.maxMean.toFixed(3)} kW</div>
              </TechPopover>
            </div>
            <p style={{ margin: "0 0 0.6rem 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              Darker cells show evening and weekend hours when sudden appliance turn-ons make forecasting harder.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
              {fingerprint.grid.map((row, d) => (
                <div key={DAY_NAMES[d]} style={{ display: "grid", gridTemplateColumns: "32px repeat(24, 1fr)", gap: "2px", alignItems: "center" }}>
                  <span className="mono-tabular" style={{ fontSize: "0.68rem", color: "var(--ink-muted)" }}>{DAY_NAMES[d]}</span>
                  {row.map((val, h) => (
                    <div
                      key={h}
                      title={`${DAY_NAMES[d]} ${String(h).padStart(2, "0")}:00 -> Mean |Error| = ${val.toFixed(3)} kW`}
                      style={{ height: "14px", borderRadius: "2px", backgroundColor: "var(--accent)", opacity: Math.max(0.08, val / fingerprint.maxMean) }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mono-tabular" style={{ display: "flex", justifyContent: "space-between", fontSize: "0.68rem", color: "var(--ink-muted)", marginTop: "0.35rem", paddingLeft: "32px" }}>
              <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
            </div>
          </div>

          {/* 2-Column Household Behavior & Peaks Panel */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "var(--space-4)",
            }}
          >
            {/* Left Card: Color-Coded Consumption Levels */}
            <div
              style={{
                padding: "var(--space-4)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: "0.25rem" }}>
                Consumption Levels ({usageInsights.n.toLocaleString("en-US")} Test Hours)
                <TechPopover label="spec" title="Data-Driven Percentile Tiers">
                  <div>Low (&lt; 33rd pct): &lt; {usageInsights.p33.toFixed(3)} kW</div>
                  <div>Moderate (33rd–66th): {usageInsights.p33.toFixed(3)}–{usageInsights.p66.toFixed(3)} kW</div>
                  <div>High (66th–95th): {usageInsights.p66.toFixed(3)}–{usageInsights.p95.toFixed(3)} kW</div>
                  <div>Peak (top 5%): ≥ {usageInsights.p95.toFixed(3)} kW</div>
                </TechPopover>
              </div>
              <p style={{ margin: "0 0 0.75rem 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                How often this home runs in each load band across the 6-month test window.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                {[
                  { label: "Low", range: `< ${usageInsights.p33.toFixed(2)} kW`, count: usageInsights.lowCount, color: "var(--accent-ok)" },
                  { label: "Moderate", range: `${usageInsights.p33.toFixed(2)}–${usageInsights.p66.toFixed(2)} kW`, count: usageInsights.modCount, color: "var(--accent-cool)" },
                  { label: "High", range: `${usageInsights.p66.toFixed(2)}–${usageInsights.p95.toFixed(2)} kW`, count: usageInsights.highCount, color: "var(--ink-muted)" },
                  { label: "Peak", range: `≥ ${usageInsights.p95.toFixed(2)} kW`, count: usageInsights.peakCount, color: "var(--accent)" },
                ].map((tier) => {
                  const sharePct = (tier.count / Math.max(1, usageInsights.n)) * 100;
                  return (
                    <div key={tier.label}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "var(--text-xs)", marginBottom: "0.2rem" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                          <span
                            className="mono-tabular"
                            style={{
                              fontSize: "0.68rem",
                              fontWeight: 700,
                              padding: "0.1rem 0.45rem",
                              borderRadius: "999px",
                              backgroundColor: tier.color,
                              color: "#fff",
                            }}
                          >
                            {tier.label}
                          </span>
                          <span className="mono-tabular" style={{ color: "var(--ink-muted)" }}>{tier.range}</span>
                        </span>
                        <span className="mono-tabular" style={{ fontWeight: 600 }}>
                          {tier.count.toLocaleString("en-US")} hrs ({sharePct.toFixed(1)}%)
                        </span>
                      </div>
                      <div style={{ height: "6px", backgroundColor: "var(--bg-sunken)", borderRadius: "999px", overflow: "hidden" }}>
                        <div className="story-bar" style={{ width: `${sharePct}%`, height: "100%", backgroundColor: tier.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Card: Peak Usage & Daily Pattern */}
            <div
              style={{
                padding: "var(--space-4)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: "0.55rem" }}>
                Peak Usage &amp; Daily Pattern
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.15rem", display: "flex", flexDirection: "column", gap: "0.5rem", fontSize: "var(--text-xs)", color: "var(--ink)" }}>
                <li>
                  <strong>Peak hour of day:</strong>{" "}
                  <span className="mono-tabular">{String(usageInsights.peakHour).padStart(2, "0")}:00</span> (avg{" "}
                  <span className="mono-tabular">{usageInsights.peakHourAvg.toFixed(2)} kW</span>)
                </li>
                <li>
                  <strong>Quietest hour of day:</strong>{" "}
                  <span className="mono-tabular">{String(usageInsights.quietHour).padStart(2, "0")}:00</span> (avg{" "}
                  <span className="mono-tabular">{usageInsights.quietHourAvg.toFixed(2)} kW</span>)
                </li>
                <li>
                  <strong>Busiest weekday:</strong> {DAY_NAMES[usageInsights.busiestDow]} (avg{" "}
                  <span className="mono-tabular">{usageInsights.busiestDowAvg.toFixed(2)} kW</span>) ·{" "}
                  <strong>Quietest:</strong> {DAY_NAMES[usageInsights.quietestDow]} (avg{" "}
                  <span className="mono-tabular">{usageInsights.quietestDowAvg.toFixed(2)} kW</span>)
                </li>
                <li>
                  <strong>Weekdays vs. Weekends:</strong> Weekdays avg{" "}
                  <span className="mono-tabular">{usageInsights.weekdayAvg.toFixed(2)} kW</span> vs. Weekends{" "}
                  <span className="mono-tabular">{usageInsights.weekendAvg.toFixed(2)} kW</span>
                </li>
                <li>
                  <strong>Top 5% Peak threshold:</strong>{" "}
                  <span className="mono-tabular">≥ {usageInsights.p95.toFixed(2)} kW</span> ({usageInsights.peakCount} test hours)
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Unified Live Predictor & What-If Simulator */}
      {tab === "simulator" && (
        <div
          className="page-enter"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "var(--space-6)",
            alignItems: "start",
          }}
        >
          {/* Left: Test the Live Model on Any Hour */}
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ fontSize: "var(--text-sm)", fontWeight: 600, marginBottom: "0.25rem" }}>
              Test the Live Model on Any Hour
            </div>
            <p style={{ margin: "0 0 0.6rem 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
              Pick any unseen test hour, enter your own guess in kW, and compare it against our model and the real meter.
            </p>
            <label className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "block", marginBottom: "0.35rem" }}>
              Test Hour ({selectedIdx + 1} / {forecast.length}): <strong>{activePoint?.target_datetime}</strong>
            </label>
            <input
              type="range"
              min={0}
              max={Math.max(0, forecast.length - 1)}
              value={selectedIdx}
              onChange={(e) => handleSelectPoint(Number(e.target.value))}
              style={{ width: "100%", marginBottom: "var(--space-3)" }}
            />
            <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="number"
                step="0.01"
                placeholder="Your guess (kW)"
                value={userGuess}
                onChange={(e) => setUserGuess(e.target.value)}
                className="mono-tabular"
                style={{
                  padding: "0.4rem 0.6rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--bg)",
                  color: "var(--ink)",
                  width: "145px",
                }}
              />
              <button
                type="button"
                onClick={handleRevealOrPredict}
                className="mono-tabular btn-tactile"
                style={{
                  padding: "0.42rem 0.8rem",
                  borderRadius: "var(--radius-sm)",
                  border: "none",
                  backgroundColor: "var(--accent)",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: "var(--text-xs)",
                  fontWeight: 600,
                }}
              >
                {apiStatus === "live" ? "Predict Live & Reveal" : "Reveal Model & Actual"}
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced((s) => !s)}
                className="mono-tabular btn-tactile"
                style={{
                  padding: "0.42rem 0.7rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--bg)",
                  color: "var(--ink)",
                  cursor: "pointer",
                  fontSize: "var(--text-xs)",
                }}
              >
                {showAdvanced ? "Hide 23 features" : "23 features"}
              </button>
            </div>

            {revealed && activePoint && (
              <div
                className="mono-tabular"
                style={{
                  marginTop: "var(--space-3)",
                  padding: "var(--space-3)",
                  backgroundColor: "var(--bg-sunken)",
                  borderRadius: "var(--radius-sm)",
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "0.5rem",
                  fontSize: "var(--text-xs)",
                }}
              >
                <div>
                  <div style={{ color: "var(--ink-muted)" }}>HGB Predicted</div>
                  <strong style={{ fontSize: "var(--text-base)", color: "var(--accent)" }}>{shownPred.toFixed(2)} kW</strong>
                </div>
                <div>
                  <div style={{ color: "var(--ink-muted)" }}>Actual</div>
                  <strong style={{ fontSize: "var(--text-base)" }}>{activePoint.actual.toFixed(2)} kW</strong>
                </div>
                <div>
                  <div style={{ color: "var(--ink-muted)" }}>|Error|</div>
                  <strong style={{ fontSize: "var(--text-base)" }}>{shownError.toFixed(2)} kW</strong>
                </div>
              </div>
            )}

            {showAdvanced && activePoint && (
              <div style={{ marginTop: "var(--space-3)", borderTop: "1px solid var(--border)", paddingTop: "var(--space-3)" }}>
                {apiStatus !== "live" && (
                  <p style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginTop: 0 }}>
                    Live editing disabled in <strong>Cached snapshot</strong> mode.
                  </p>
                )}
                <div style={{ maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {featureGroups.map(([grp, fList]) => (
                    <div key={grp}>
                      <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)" }}>{grp}</div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.3rem" }}>
                        {fList.map((f) => {
                          const val = editedFeatures[f.name] ?? activePoint.features[f.name] ?? 0;
                          return (
                            <label key={f.name} className="mono-tabular" style={{ fontSize: "0.7rem", display: "flex", flexDirection: "column" }}>
                              <span style={{ color: "var(--ink-muted)" }}>{f.name}</span>
                              <input
                                type="number"
                                step="0.01"
                                disabled={apiStatus !== "live"}
                                value={val}
                                onChange={(e) => setEditedFeatures((prev) => ({ ...prev, [f.name]: Number(e.target.value) }))}
                                style={{
                                  padding: "0.2rem 0.35rem",
                                  fontSize: "0.72rem",
                                  border: "1px solid var(--border)",
                                  borderRadius: "3px",
                                  backgroundColor: "var(--bg)",
                                  color: "var(--ink)",
                                }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Live What-If Simulator (updates readout immediately right next to sliders) */}
          <div
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
              <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>What-If Next-Hour Simulator</span>
              <button
                type="button"
                onClick={() => handleSelectPoint(selectedIdx)}
                className="mono-tabular btn-tactile"
                style={{
                  padding: "0.22rem 0.55rem",
                  fontSize: "0.7rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--bg)",
                  color: "var(--ink)",
                  cursor: "pointer",
                }}
              >
                Reset to test hour
              </button>
            </div>

            {/* Instant readout right at top of What-If card */}
            <div
              key={readoutTick}
              className="mono-tabular readout-flash"
              style={{
                padding: "0.65rem 0.85rem",
                backgroundColor: "var(--bg-sunken)",
                borderRadius: "var(--radius-sm)",
                marginBottom: "var(--space-3)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                flexWrap: "wrap",
                gap: "0.4rem",
              }}
            >
              <span>
                Estimated Next Hour:{" "}
                <strong style={{ color: "var(--accent)", fontSize: "var(--text-xl)" }}>
                  {(whatIfLivePred ?? whatIfBaselinePred).toFixed(2)} kW
                </strong>
              </span>
              <span style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                {whatIfLivePred !== null ? "● Live HGB" : "○ Offline baseline"}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
              <label className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <span>Previous Hour Usage: <strong>{whatIfLag1.toFixed(2)} kW</strong></span>
                <input type="range" min={0.1} max={6.5} step={0.05} value={whatIfLag1} onChange={(e) => { setWhatIfLag1(Number(e.target.value)); triggerSignalPulse(); }} />
              </label>
              <label className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <span>24h Ago Usage: <strong>{whatIfLag24.toFixed(2)} kW</strong></span>
                <input type="range" min={0.1} max={6.5} step={0.05} value={whatIfLag24} onChange={(e) => { setWhatIfLag24(Number(e.target.value)); triggerSignalPulse(); }} />
              </label>
              <label className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <span>Hour of Day: <strong>{String(whatIfHour).padStart(2, "0")}:00</strong></span>
                <input type="range" min={0} max={23} step={1} value={whatIfHour} onChange={(e) => { setWhatIfHour(Number(e.target.value)); triggerSignalPulse(); }} />
              </label>
              <label className="mono-tabular" style={{ fontSize: "var(--text-xs)", display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                <span>Day of Week</span>
                <select
                  value={whatIfDow}
                  onChange={(e) => { setWhatIfDow(Number(e.target.value)); triggerSignalPulse(); }}
                  style={{
                    padding: "0.35rem 0.5rem",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--bg)",
                    color: "var(--ink)",
                    fontSize: "var(--text-xs)",
                  }}
                >
                  {DAY_NAMES.map((d, idx) => (
                    <option key={d} value={idx}>{d}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Co-Primary Same-Hour High-Accuracy Estimator (87.9% R², No Global_intensity) */}
          {sameHour.samples.length > 0 && (
            <div
              style={{
                gridColumn: "1 / -1",
                padding: "var(--space-5)",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--accent-ok)",
                borderLeft: "4px solid var(--accent-ok)",
                borderRadius: "var(--radius-md)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
                <div>
                  <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent-ok)", fontWeight: 700 }}>
                    HIGH-ACCURACY MODE · {(sameHour.R2 * 100).toFixed(1)}% R² · SAME-HOUR ESTIMATOR (NO GLOBAL_INTENSITY)
                  </span>
                  <TechPopover label="spec" title="17-Feature Same-Hour Model">
                    <div>Model: {sameHour.model}</div>
                    <div>Test R² = {sameHour.R2.toFixed(6)} | RMSE = {sameHour.RMSE.toFixed(6)} kW | MAE = {sameHour.MAE.toFixed(6)} kW</div>
                    <div>Zero Global_intensity (no Ohm&apos;s-law cheat)</div>
                  </TechPopover>
                  <p style={{ margin: "0.2rem 0 0 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                    Reconstructs total household power from sub-meters, voltage, reactive power, and calendar time.
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                  <select
                    value={sameHourIdx}
                    onChange={(e) => {
                      setSameHourIdx(Number(e.target.value));
                      setSameHourLivePred(null);
                    }}
                    className="mono-tabular"
                    style={{
                      padding: "0.35rem 0.5rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--bg)",
                      color: "var(--ink)",
                      fontSize: "var(--text-xs)",
                    }}
                  >
                    {sameHour.samples.map((s, idx) => (
                      <option key={s.datetime} value={idx}>
                        {s.datetime} (Actual {s.actual.toFixed(2)} kW)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      const rec = sameHour.samples[sameHourIdx];
                      if (!rec) return;
                      triggerSignalPulse();
                      if (apiStatus === "live") {
                        try {
                          const res = await fetch(`${apiBase}/predict-same-hour`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ features: rec.features }),
                          });
                          if (res.ok) {
                            const data = (await res.json()) as { prediction_kw?: number };
                            if (typeof data.prediction_kw === "number") {
                              setSameHourLivePred(data.prediction_kw);
                              return;
                            }
                          }
                        } catch {
                          // fallback to cached
                        }
                      }
                      setSameHourLivePred(rec.pred);
                    }}
                    className="mono-tabular btn-tactile"
                    style={{
                      padding: "0.4rem 0.85rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--accent-ok)",
                      backgroundColor: "var(--accent-ok)",
                      color: "#fff",
                      cursor: "pointer",
                      fontSize: "var(--text-xs)",
                      fontWeight: 600,
                    }}
                  >
                    Estimate Same-Hour kW
                  </button>
                </div>
              </div>

              {(() => {
                const rec = sameHour.samples[sameHourIdx];
                if (!rec) return null;
                const est = sameHourLivePred ?? rec.pred;
                const err = Math.abs(rec.actual - est);
                return (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem", padding: "0.75rem", backgroundColor: "var(--bg-sunken)", borderRadius: "var(--radius-sm)" }}>
                    <div>
                      <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>ACTUAL POWER</div>
                      <div className="mono-tabular" style={{ fontSize: "var(--text-lg)", fontWeight: 700 }}>{rec.actual.toFixed(2)} kW</div>
                    </div>
                    <div>
                      <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>87.9% R² ESTIMATE</div>
                      <div className="mono-tabular" style={{ fontSize: "var(--text-lg)", fontWeight: 700, color: "var(--accent-ok)" }}>{est.toFixed(2)} kW</div>
                    </div>
                    <div>
                      <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>ERROR</div>
                      <div className="mono-tabular" style={{ fontSize: "var(--text-lg)", fontWeight: 700 }}>{err.toFixed(3)} kW</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Compare Two Hours Isolated */}
      {tab === "compare" && forecast.length > 1 && (
        <div
          className="page-enter"
          style={{
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.35rem" }}>
            <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Compare Two Hours Side by Side</span>
            <button
              type="button"
              onClick={() => {
                setCompareIdxA(comparePresets.calmIdx);
                setCompareIdxB(comparePresets.peakIdx);
              }}
              className="mono-tabular btn-tactile"
              style={{
                padding: "0.25rem 0.6rem",
                fontSize: "0.72rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                color: "var(--ink)",
                cursor: "pointer",
              }}
            >
              Preset: Calm Overnight vs. Peak Evening
            </button>
          </div>
          <p style={{ margin: "0 0 0.8rem 0", fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            Contrast any two unseen test hours to see why quiet overnight baselines are easy to forecast while sudden evening spikes carry larger errors.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--space-4)" }}>
            {[
              { label: "Hour A", idx: compareIdxA, setIdx: setCompareIdxA },
              { label: "Hour B", idx: compareIdxB, setIdx: setCompareIdxB },
            ].map(({ label, idx, setIdx }) => {
              const pt = forecast[idx] ?? forecast[0];
              const err = Math.abs(pt.actual - pt.hgb_pred);
              return (
                <div
                  key={label}
                  style={{
                    padding: "var(--space-4)",
                    backgroundColor: "var(--bg-sunken)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="mono-tabular" style={{ fontSize: "0.75rem", color: "var(--accent)", fontWeight: 600 }}>
                    {label} · {pt.target_datetime}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={forecast.length - 1}
                    value={idx}
                    onChange={(e) => setIdx(Number(e.target.value))}
                    style={{ width: "100%", margin: "0.5rem 0" }}
                  />
                  <div className="mono-tabular" style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--text-sm)" }}>
                    <span>Actual: <strong>{pt.actual.toFixed(2)} kW</strong></span>
                    <span>Pred: <strong>{pt.hgb_pred.toFixed(2)} kW</strong></span>
                    <span>|Err|: <strong style={{ color: "var(--accent)" }}>{err.toFixed(2)} kW</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
