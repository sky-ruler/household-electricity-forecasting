"use client";

import { useEffect, useState } from "react";
import { Play, AlertCircle, CheckCircle2 } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface SameHourSample {
  datetime: string;
  actual: number;
  pred: number;
  features: Record<string, number>;
}

interface SameHourSummary {
  samples: SameHourSample[];
}

function parseTimestamp(dtStr: string): {
  valid: boolean;
  hour: number;
  dayOfWeek: number;
  month: number;
  dayOfYear: number;
  isWeekend: number;
} {
  const m = dtStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) {
    return { valid: false, hour: 12, dayOfWeek: 0, month: 1, dayOfYear: 1, isWeekend: 0 };
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6] ?? "0");

  const utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day ||
    utc.getUTCHours() !== hour ||
    utc.getUTCMinutes() !== minute
  ) {
    return { valid: false, hour: 12, dayOfWeek: 0, month: 1, dayOfYear: 1, isWeekend: 0 };
  }

  const dayOfWeek = (utc.getUTCDay() + 6) % 7; // Python Mon=0..Sun=6
  const startOfYearUtc = Date.UTC(year, 0, 0);
  const dayOfYear = Math.round((Date.UTC(year, month - 1, day) - startOfYearUtc) / 86_400_000);
  const isWeekend = dayOfWeek >= 5 ? 1 : 0;

  return { valid: true, hour, dayOfWeek, month, dayOfYear, isWeekend };
}

function build30Features(
  dtStr: string,
  voltage: number,
  reactive: number,
  s1: number,
  s2: number,
  s3: number
): Record<string, number> | null {
  const parsed = parseTimestamp(dtStr);
  if (!parsed.valid) return null;

  const { hour, dayOfWeek, month, dayOfYear, isWeekend } = parsed;
  const subTotal = s1 + s2 + s3;
  return {
    Global_reactive_power: reactive,
    Voltage: voltage,
    Sub_metering_1: s1,
    Sub_metering_2: s2,
    Sub_metering_3: s3,
    sub_total: subTotal,
    sub_1_ratio: s1 / (subTotal + 1.0),
    sub_2_ratio: s2 / (subTotal + 1.0),
    sub_3_ratio: s3 / (subTotal + 1.0),
    sub_1_active: s1 > 0 ? 1 : 0,
    sub_2_active: s2 > 0 ? 1 : 0,
    sub_3_active: s3 > 0 ? 1 : 0,
    reactive_per_volt: reactive / (voltage + 1e-6),
    log_sub_total: Math.log1p(subTotal),
    log_sub_1: Math.log1p(s1),
    log_sub_2: Math.log1p(s2),
    log_sub_3: Math.log1p(s3),
    hour,
    day_of_week: dayOfWeek,
    month,
    day_of_year: dayOfYear,
    is_weekend: isWeekend,
    hour_sin: Math.sin((2 * Math.PI * hour) / 24.0),
    hour_cos: Math.cos((2 * Math.PI * hour) / 24.0),
    dow_sin: Math.sin((2 * Math.PI * dayOfWeek) / 7.0),
    dow_cos: Math.cos((2 * Math.PI * dayOfWeek) / 7.0),
    month_sin: Math.sin((2 * Math.PI * month) / 12.0),
    month_cos: Math.cos((2 * Math.PI * month) / 12.0),
    doy_sin: Math.sin((2 * Math.PI * dayOfYear) / 365.25),
    doy_cos: Math.cos((2 * Math.PI * dayOfYear) / 365.25),
  };
}

const AHEAD_EDIT_KEYS = [
  "lag_1h",
  "lag_2h",
  "lag_24h",
  "lag_168h",
  "rolling_mean_3h",
  "rolling_mean_24h",
  "Voltage_t",
  "Sub_metering_1_t",
  "Sub_metering_3_t",
] as const;

export default function PredictPage() {
  const [tab, setTab] = useState<"same_hour" | "1h_ahead">("same_hour");
  const [samples, setSamples] = useState<SameHourSample[]>([]);
  const [selectedTs, setSelectedTs] = useState<string>("");

  // 6 simple base inputs for Any-Day/Time (stored as clean strings while typing)
  const [dtStr, setDtStr] = useState("2010-11-26 20:00");
  const [voltageStr, setVoltageStr] = useState("239.0");
  const [reactiveStr, setReactiveStr] = useState("0.08");
  const [s1Str, setS1Str] = useState("0");
  const [s2Str, setS2Str] = useState("0");
  const [s3Str, setS3Str] = useState("0");
  const [sameHourActual, setSameHourActual] = useState<number | null>(null);

  // 1h-ahead sample state
  const [aheadFeatures, setAheadFeatures] = useState<Record<string, number> | null>(null);
  const [aheadInputs, setAheadInputs] = useState<Record<string, string>>({});
  const [aheadActual, setAheadActual] = useState<number | null>(null);
  const [aheadTs, setAheadTs] = useState<string>("");

  const [actualKw, setActualKw] = useState<number | null>(null);
  const [predKw, setPredKw] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [modelName, setModelName] = useState<string>("");
  const [callCount, setCallCount] = useState(0);
  const [callLog, setCallLog] = useState<Array<{ id: number; mode: string; ts: string; pred: number; ms: number }>>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/data/same_hour_summary.json")
      .then((r) => r.json())
      .then((d: SameHourSummary) => {
        if (d.samples?.length) {
          setSamples(d.samples);
          const last = d.samples[d.samples.length - 1];
          setSelectedTs(last.datetime);
          setDtStr(last.datetime.slice(0, 16));
          setVoltageStr(last.features.Voltage.toFixed(2));
          setReactiveStr(last.features.Global_reactive_power.toFixed(4));
          setS1Str(last.features.Sub_metering_1.toFixed(1));
          setS2Str(last.features.Sub_metering_2.toFixed(1));
          setS3Str(last.features.Sub_metering_3.toFixed(1));
          setSameHourActual(last.actual);
          setActualKw(last.actual);
          setPredKw(null);
        }
      })
      .catch(() => {});
  }, []);

  const recordCall = (mode: string, ts: string, pred: number, ms: number) => {
    setCallCount((c) => {
      const next = c + 1;
      setCallLog((prev) => [{ id: next, mode, ts, pred, ms }, ...prev].slice(0, 4));
      return next;
    });
  };

  const handleSelectSample = (ts: string) => {
    setSelectedTs(ts);
    const found = samples.find((s) => s.datetime === ts);
    if (!found) return;
    setDtStr(found.datetime.slice(0, 16));
    setVoltageStr(found.features.Voltage.toFixed(2));
    setReactiveStr(found.features.Global_reactive_power.toFixed(4));
    setS1Str(found.features.Sub_metering_1.toFixed(1));
    setS2Str(found.features.Sub_metering_2.toFixed(1));
    setS3Str(found.features.Sub_metering_3.toFixed(1));
    setSameHourActual(found.actual);
    setActualKw(found.actual);
    setPredKw(null);
    setLatencyMs(null);
    setError("");
  };

  const runSameHourPredict = async () => {
    setError("");
    const voltage = Number(voltageStr);
    const reactive = Number(reactiveStr);
    const s1 = Number(s1Str);
    const s2 = Number(s2Str);
    const s3 = Number(s3Str);
    if (![voltage, reactive, s1, s2, s3].every(Number.isFinite)) {
      setError("Enter valid finite numbers for Voltage, Reactive Power, and Sub-meters.");
      return;
    }
    const features = build30Features(dtStr, voltage, reactive, s1, s2, s3);
    if (!features) {
      setError("Invalid Date & Time. Use format YYYY-MM-DD HH:MM (e.g. 2010-11-26 20:00).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict-same-hour`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features }),
      });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setPredKw(data.prediction_kw);
      setLatencyMs(data.latency_ms);
      setModelName(data.model);
      setActualKw(sameHourActual);
      recordCall("Any-Day", dtStr, data.prediction_kw, data.latency_ms);
    } catch {
      setError(
        `Backend unreachable at ${API_BASE}. Start it with: .\\.venv\\Scripts\\python.exe -m uvicorn backend.main:app --port 8000`
      );
    } finally {
      setLoading(false);
    }
  };

  const loadAheadSample = async () => {
    setLoading(true);
    setError("");
    setPredKw(null);
    setLatencyMs(null);
    try {
      const res = await fetch(`${API_BASE}/sample`);
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setAheadTs(data.target_datetime);
      setAheadActual(data.actual_kw);
      setAheadFeatures(data.features);
      const initStrs: Record<string, string> = {};
      AHEAD_EDIT_KEYS.forEach((k) => {
        initStrs[k] = Number(data.features[k] ?? 0).toFixed(3);
      });
      setAheadInputs(initStrs);
      setActualKw(data.actual_kw);
      setModelName("HistGradientBoostingRegressor (23 features)");
    } catch {
      setError(
        `Backend unreachable at ${API_BASE}. Start it with: .\\.venv\\Scripts\\python.exe -m uvicorn backend.main:app --port 8000`
      );
    } finally {
      setLoading(false);
    }
  };

  const runAheadPredict = async () => {
    if (!aheadFeatures) return;
    const merged: Record<string, number> = { ...aheadFeatures };
    for (const k of AHEAD_EDIT_KEYS) {
      const parsed = Number(aheadInputs[k]);
      if (!Number.isFinite(parsed)) {
        setError(`Enter a valid finite number for ${k}.`);
        return;
      }
      merged[k] = parsed;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: merged }),
      });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setPredKw(data.prediction_kw);
      setLatencyMs(data.latency_ms);
      setModelName(data.model);
      setActualKw(aheadActual);
      recordCall("1h-Ahead", aheadTs.slice(0, 16), data.prediction_kw, data.latency_ms);
    } catch {
      setError(`Backend unreachable at ${API_BASE}.`);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (next: "same_hour" | "1h_ahead") => {
    if (next === tab) return;
    setTab(next);
    setError("");
    setPredKw(null);
    setLatencyMs(null);
    if (next === "same_hour") {
      setActualKw(sameHourActual);
      setModelName("");
    } else {
      setActualKw(aheadActual);
      if (!aheadFeatures) void loadAheadSample();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2530] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">Live Prediction Lab</h1>
          <p className="text-sm text-[#9CA3AF] max-w-[65ch]">
            Run live inference against the trained FastAPI models without Global_intensity leakage.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#1E2530] bg-[#12161C] p-1 text-xs font-medium">
          <button
            onClick={() => switchTab("same_hour")}
            className={`px-3 py-1.5 rounded transition-colors ${
              tab === "same_hour" ? "bg-amber-500 text-black" : "text-[#9CA3AF] hover:text-white"
            }`}
          >
            Any-Day/Time (88.13% R²)
          </button>
          <button
            onClick={() => switchTab("1h_ahead")}
            className={`px-3 py-1.5 rounded transition-colors ${
              tab === "1h_ahead" ? "bg-amber-500 text-black" : "text-[#9CA3AF] hover:text-white"
            }`}
          >
            1h-Ahead Forecast (60.87% R²)
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-mono">{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-7 p-5 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-4">
          {tab === "same_hour" ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">6 Base Inputs → 30 Engineered Features</h2>
                {samples.length > 0 && (
                  <select
                    value={selectedTs}
                    onChange={(e) => handleSelectSample(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-[#2B3444] bg-[#0B0D10] text-xs font-mono"
                    aria-label="Load held-out test timestamp"
                  >
                    {samples.slice(-40).reverse().map((s) => (
                      <option key={s.datetime} value={s.datetime}>
                        Test: {s.datetime} ({s.actual.toFixed(2)} kW)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Date & Time (YYYY-MM-DD HH:MM)</span>
                  <input
                    type="text"
                    value={dtStr}
                    onChange={(e) => {
                      setDtStr(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Voltage (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={voltageStr}
                    onChange={(e) => {
                      setVoltageStr(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Global_reactive_power (kW)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={reactiveStr}
                    onChange={(e) => {
                      setReactiveStr(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-amber-400 font-mono">Sub_metering_1 — Kitchen (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s1Str}
                    onChange={(e) => {
                      setS1Str(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-cyan-400 font-mono">Sub_metering_2 — Laundry (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s2Str}
                    onChange={(e) => {
                      setS2Str(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-400 font-mono">Sub_metering_3 — Heater/AC (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s3Str}
                    onChange={(e) => {
                      setS3Str(e.target.value);
                      setSameHourActual(null);
                      setActualKw(null);
                      setPredKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
              </div>

              <button
                onClick={runSameHourPredict}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 text-black text-sm font-medium hover:bg-amber-400 disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {loading ? "Running Ensemble..." : "Predict Global_active_power"}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">1-Hour-Ahead Lag Features (Target: {aheadTs || "—"})</h2>
                <button
                  onClick={loadAheadSample}
                  className="px-2.5 py-1 rounded border border-[#2B3444] text-xs font-mono hover:bg-[#1A2029]"
                >
                  Reload Test Sample
                </button>
              </div>

              {aheadFeatures ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {AHEAD_EDIT_KEYS.map((key) => (
                    <label key={key} className="space-y-1">
                      <span className="text-[#9CA3AF] font-mono">{key}</span>
                      <input
                        type="number"
                        step="0.01"
                        value={aheadInputs[key] ?? ""}
                        onChange={(e) => {
                          setAheadInputs({ ...aheadInputs, [key]: e.target.value });
                          setAheadActual(null);
                          setActualKw(null);
                          setPredKw(null);
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                      />
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#9CA3AF]">Click Reload Test Sample to load 23 lag features from the API.</p>
              )}

              <button
                onClick={runAheadPredict}
                disabled={loading || !aheadFeatures}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 text-black text-sm font-medium hover:bg-amber-400 disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                {loading ? "Forecasting..." : "Forecast Next Hour (t+1h)"}
              </button>
            </>
          )}
        </div>

        {/* Output Panel */}
        <div className="lg:col-span-5 p-5 rounded-lg border border-[#1E2530] bg-[#12161C] flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[#9CA3AF]">
              <span>MODEL OUTPUT {callCount > 0 ? `· LIVE CALL #${callCount}` : "· CLICK PREDICT"}</span>
              {latencyMs !== null && (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 200 OK · {latencyMs.toFixed(1)} ms
                </span>
              )}
            </div>

            <div className="p-4 rounded-lg border border-[#1E2530] bg-[#0B0D10]">
              <div className="text-xs font-mono text-[#9CA3AF]">Predicted Global_active_power</div>
              <div className="text-4xl font-mono font-semibold text-amber-400 tabular-nums mt-1">
                {predKw !== null ? predKw.toFixed(4) : "—"} <span className="text-base text-[#9CA3AF]">kW</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3 rounded border border-[#1E2530] bg-[#0B0D10]">
                <div className="text-[#9CA3AF]">Actual (Test)</div>
                <div className="text-lg font-semibold mt-0.5">
                  {actualKw !== null ? `${actualKw.toFixed(4)} kW` : "Custom input"}
                </div>
              </div>
              <div className="p-3 rounded border border-[#1E2530] bg-[#0B0D10]">
                <div className="text-[#9CA3AF]">Absolute Error</div>
                <div className="text-lg font-semibold mt-0.5">
                  {actualKw !== null && predKw !== null
                    ? `${Math.abs(actualKw - predKw).toFixed(4)} kW`
                    : "—"}
                </div>
              </div>
            </div>
          </div>

          {callLog.length > 0 && (
            <div className="space-y-1.5 border-t border-[#1E2530] pt-3">
              <div className="text-[11px] font-mono text-[#9CA3AF]">RECENT LIVE API CALLS</div>
              {callLog.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#9CA3AF]">
                  <span>#{c.id} · {c.mode} · {c.ts}</span>
                  <span className="text-emerald-400">{c.pred.toFixed(4)} kW ({c.ms.toFixed(0)} ms)</span>
                </div>
              ))}
            </div>
          )}

          <div className="text-[11px] font-mono text-[#6B7280] border-t border-[#1E2530] pt-3">
            {modelName || (tab === "same_hour" ? "Ensemble (HGB+ET+RF+MLP, log1p)" : "HistGradientBoostingRegressor")} · Zero Global_intensity leakage
          </div>
        </div>
      </div>
    </div>
  );
}
