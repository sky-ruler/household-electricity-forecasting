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

interface DayHourPred {
  hour: number;
  prediction_kw: number;
}

interface DayCurve {
  date: string;
  activeHour: number;
  hours: DayHourPred[];
  peak_hour: number;
  peak_kw: number;
  low_hour: number;
  low_kw: number;
}

const SCENARIO_PRESETS = [
  { label: "Winter Dinner Peak", dt: "2009-12-20 19:00", voltage: "238.5", reactive: "0.18", s1: "38", s2: "0", s3: "18" },
  { label: "Weekend Laundry", dt: "2010-03-07 10:00", voltage: "241.0", reactive: "0.14", s1: "0", s2: "42", s3: "12" },
  { label: "Summer Night", dt: "2010-08-05 03:00", voltage: "242.5", reactive: "0.06", s1: "0", s2: "0", s3: "0" },
] as const;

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
  const [dayCurve, setDayCurve] = useState<DayCurve | null>(null);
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
    setDayCurve(null);
    setError("");
  };

  const applyPreset = (preset: (typeof SCENARIO_PRESETS)[number]) => {
    setSelectedTs("");
    setDtStr(preset.dt);
    setVoltageStr(preset.voltage);
    setReactiveStr(preset.reactive);
    setS1Str(preset.s1);
    setS2Str(preset.s2);
    setS3Str(preset.s3);
    setSameHourActual(null);
    setActualKw(null);
    setPredKw(null);
    setLatencyMs(null);
    setDayCurve(null);
    setError("");
  };

  const clearSameHourOutput = () => {
    setSameHourActual(null);
    setActualKw(null);
    setPredKw(null);
    setDayCurve(null);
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
    if (voltage <= 0 || reactive < 0 || s1 < 0 || s2 < 0 || s3 < 0) {
      setError("Voltage must be positive (> 0) and reactive power / sub-meters must be >= 0.");
      return;
    }
    const parsedTime = parseTimestamp(dtStr);
    const features = build30Features(dtStr, voltage, reactive, s1, s2, s3);
    if (!features || !parsedTime.valid) {
      setError("Invalid Date & Time. Use format YYYY-MM-DD HH:MM (e.g. 2010-11-26 20:00).");
      return;
    }
    const dateOnly = dtStr.trim().slice(0, 10);

    setLoading(true);
    try {
      const [singleRes, dayRes] = await Promise.all([
        fetch(`${API_BASE}/predict-same-hour`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ features }),
        }),
        fetch(`${API_BASE}/predict-day`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: dateOnly,
            voltage,
            global_reactive_power: reactive,
            sub_metering_1: s1,
            sub_metering_2: s2,
            sub_metering_3: s3,
          }),
        }),
      ]);
      if (!singleRes.ok) throw new Error(`API error ${singleRes.status}`);
      const data = await singleRes.json();
      setPredKw(data.prediction_kw);
      setLatencyMs(data.latency_ms);
      setModelName(data.model);
      setActualKw(sameHourActual);
      recordCall("Any-Day", dtStr, data.prediction_kw, data.latency_ms);

      if (dayRes.ok) {
        const dayJson = await dayRes.json();
        setDayCurve({
          date: dayJson.date,
          activeHour: parsedTime.hour,
          hours: dayJson.hours,
          peak_hour: dayJson.peak_hour,
          peak_kw: dayJson.peak_kw,
          low_hour: dayJson.low_hour,
          low_kw: dayJson.low_kw,
        });
      }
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
      setDayCurve(null);
      if (!aheadFeatures) void loadAheadSample();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1E2530] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">Live Prediction Lab</h1>
          <p className="text-sm text-[#9CA3AF] max-w-[65ch] text-pretty">
            Run live inference against the trained FastAPI models without Global_intensity&nbsp;leakage.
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

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-[#9CA3AF]">Presets:</span>
                {SCENARIO_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="min-h-[28px] px-2.5 py-1 rounded border border-[#2B3444] bg-[#0B0D10] text-xs font-mono text-[#D1D5DB] hover:border-amber-500/60 hover:text-amber-300 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Date & Time (YYYY-MM-DD HH:MM)</span>
                  <input
                    type="text"
                    value={dtStr}
                    onChange={(e) => {
                      setDtStr(e.target.value);
                      clearSameHourOutput();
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
                      clearSameHourOutput();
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
                      clearSameHourOutput();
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
                      clearSameHourOutput();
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
                      clearSameHourOutput();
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
                      clearSameHourOutput();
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

            <div className="border-t border-b border-[#1E2530] py-4 space-y-1">
              <div className="text-xs font-mono text-[#9CA3AF]">Predicted Global_active_power</div>
              <div className="text-4xl font-mono font-semibold text-amber-400 tabular-nums">
                {predKw !== null ? predKw.toFixed(4) : "—"} <span className="text-base text-[#9CA3AF]">kW</span>
              </div>
              {tab === "same_hour" && predKw !== null && (
                <div className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                  Test band (±0.25 kW): {Math.max(0, predKw - 0.25).toFixed(2)} – {(predKw + 0.25).toFixed(2)} kW (81.77% hit rate)
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-mono tabular-nums">
              <div>
                <div className="text-[#9CA3AF]">Actual (Test)</div>
                <div className="text-lg font-semibold mt-0.5">
                  {actualKw !== null ? `${actualKw.toFixed(4)} kW` : "Custom input"}
                </div>
              </div>
              <div>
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
              <div className="text-xs font-mono text-[#9CA3AF]">RECENT LIVE API CALLS</div>
              {callLog.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-xs font-mono tabular-nums text-[#9CA3AF]">
                  <span>#{c.id} · {c.mode} · {c.ts}</span>
                  <span className="text-emerald-400">{c.pred.toFixed(4)} kW ({c.ms.toFixed(0)} ms)</span>
                </div>
              ))}
            </div>
          )}

          <div className="text-xs font-mono text-[#9CA3AF] border-t border-[#1E2530] pt-3">
            {modelName || (tab === "same_hour" ? "Ensemble (HGB+ET+RF+MLP, log1p)" : "HistGradientBoostingRegressor")} · Zero Global_intensity leakage
          </div>
        </div>
      </div>

      {/* Live 24-Hour Day Profile Curve */}
      {tab === "same_hour" && dayCurve && (() => {
        const w = 720;
        const h = 210;
        const padL = 48;
        const padR = 20;
        const padT = 18;
        const padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const maxKw = Math.max(2.5, ...dayCurve.hours.map((pt) => pt.prediction_kw)) * 1.12;
        const toX = (hr: number) => padL + (hr / 23) * plotW;
        const toY = (kw: number) => padT + plotH - (kw / maxKw) * plotH;
        const linePath = dayCurve.hours
          .map((pt, idx) => `${idx === 0 ? "M" : "L"}${toX(pt.hour).toFixed(1)},${toY(pt.prediction_kw).toFixed(1)}`)
          .join(" ");
        const areaPath = `${linePath} L${toX(23).toFixed(1)},${(padT + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
        const activePt = dayCurve.hours.find((pt) => pt.hour === dayCurve.activeHour);
        const yTicks = [0, maxKw * 0.5, maxKw];

        return (
          <section className="p-5 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                24-Hour Day Load Curve — {dayCurve.date} (Live Ensemble Sweep)
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
                <span className="text-amber-400">
                  Peak: {String(dayCurve.peak_hour).padStart(2, "0")}:00 ({dayCurve.peak_kw.toFixed(2)} kW)
                </span>
                <span className="text-cyan-400">
                  Low: {String(dayCurve.low_hour).padStart(2, "0")}:00 ({dayCurve.low_kw.toFixed(2)} kW)
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="w-full h-auto"
              role="img"
              aria-label={`24-hour predicted household load curve for ${dayCurve.date}`}
            >
              <defs>
                <linearGradient id="dayCurveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {yTicks.map((tick, idx) => {
                const yy = toY(tick);
                return (
                  <g key={idx}>
                    <line x1={padL} y1={yy} x2={w - padR} y2={yy} stroke="#1E2530" strokeWidth="1" />
                    <text
                      x={padL - 8}
                      y={yy + 4}
                      textAnchor="end"
                      fill="#9CA3AF"
                      fontSize="12"
                      fontFamily="monospace"
                    >
                      {tick.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              <text
                x={12}
                y={padT + plotH / 2}
                textAnchor="middle"
                fill="#9CA3AF"
                fontSize="12"
                fontFamily="monospace"
                transform={`rotate(-90 12 ${padT + plotH / 2})`}
              >
                kW
              </text>

              {[0, 4, 8, 12, 16, 20, 23].map((hr) => (
                <text
                  key={hr}
                  x={toX(hr)}
                  y={h - 10}
                  textAnchor="middle"
                  fill="#9CA3AF"
                  fontSize="12"
                  fontFamily="monospace"
                >
                  {String(hr).padStart(2, "0")}:00
                </text>
              ))}

              <path d={areaPath} fill="url(#dayCurveFill)" />
              <path d={linePath} fill="none" stroke="#F59E0B" strokeWidth="2.2" />

              {activePt && (
                <g>
                  <line
                    x1={toX(activePt.hour)}
                    y1={padT}
                    x2={toX(activePt.hour)}
                    y2={padT + plotH}
                    stroke="#10B981"
                    strokeDasharray="4 3"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={toX(activePt.hour)}
                    cy={toY(activePt.prediction_kw)}
                    r="4.5"
                    fill="#10B981"
                    stroke="#0B0D10"
                    strokeWidth="1.5"
                  />
                </g>
              )}
            </svg>

            <p className="text-xs text-[#9CA3AF] max-w-[65ch]">
              Shows how the 30-feature ensemble predicts hourly Global_active_power across all 24 hours of {dayCurve.date} (in kW) with your current voltage and sub-metering inputs held steady; the dashed green line marks the selected hour.
            </p>
          </section>
        );
      })()}
    </div>
  );
}
