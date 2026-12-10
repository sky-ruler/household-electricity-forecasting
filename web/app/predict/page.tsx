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

function build30Features(
  dtStr: string,
  voltage: number,
  reactive: number,
  s1: number,
  s2: number,
  s3: number
): Record<string, number> {
  const iso = dtStr.includes("T") ? dtStr : dtStr.replace(" ", "T");
  const dt = new Date(iso);
  const valid = !Number.isNaN(dt.getTime());
  const hour = valid ? dt.getHours() : 12;
  const jsDay = valid ? dt.getDay() : 0; // Sun=0..Sat=6
  const dayOfWeek = (jsDay + 6) % 7; // Python Mon=0..Sun=6
  const month = valid ? dt.getMonth() + 1 : 1;
  const startOfYear = valid ? new Date(dt.getFullYear(), 0, 0) : new Date(2010, 0, 0);
  const dayOfYear = valid ? Math.floor((dt.getTime() - startOfYear.getTime()) / 86_400_000) : 1;
  const isWeekend = dayOfWeek >= 5 ? 1 : 0;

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

export default function PredictPage() {
  const [tab, setTab] = useState<"same_hour" | "1h_ahead">("same_hour");
  const [samples, setSamples] = useState<SameHourSample[]>([]);
  const [selectedTs, setSelectedTs] = useState<string>("");

  // 6 simple base inputs for Any-Day/Time
  const [dtStr, setDtStr] = useState("2010-11-26 20:00");
  const [voltage, setVoltage] = useState(239.0);
  const [reactive, setReactive] = useState(0.08);
  const [s1, setS1] = useState(0);
  const [s2, setS2] = useState(0);
  const [s3, setS3] = useState(0);

  // 1h-ahead sample state
  const [aheadFeatures, setAheadFeatures] = useState<Record<string, number> | null>(null);
  const [aheadActual, setAheadActual] = useState<number | null>(null);
  const [aheadTs, setAheadTs] = useState<string>("");

  const [actualKw, setActualKw] = useState<number | null>(null);
  const [predKw, setPredKw] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [modelName, setModelName] = useState<string>("");
  const [callCount, setCallCount] = useState(0);
  const [callLog, setCallLog] = useState<Array<{ id: number; ts: string; pred: number; ms: number }>>([]);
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
          setVoltage(Number(last.features.Voltage.toFixed(2)));
          setReactive(Number(last.features.Global_reactive_power.toFixed(4)));
          setS1(Number(last.features.Sub_metering_1.toFixed(1)));
          setS2(Number(last.features.Sub_metering_2.toFixed(1)));
          setS3(Number(last.features.Sub_metering_3.toFixed(1)));
          setActualKw(last.actual);
          setPredKw(null);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectSample = (ts: string) => {
    setSelectedTs(ts);
    const found = samples.find((s) => s.datetime === ts);
    if (!found) return;
    setDtStr(found.datetime.slice(0, 16));
    setVoltage(Number(found.features.Voltage.toFixed(2)));
    setReactive(Number(found.features.Global_reactive_power.toFixed(4)));
    setS1(Number(found.features.Sub_metering_1.toFixed(1)));
    setS2(Number(found.features.Sub_metering_2.toFixed(1)));
    setS3(Number(found.features.Sub_metering_3.toFixed(1)));
    setActualKw(found.actual);
    setPredKw(null);
    setLatencyMs(null);
    setError("");
  };

  const runSameHourPredict = async () => {
    setLoading(true);
    setError("");
    try {
      const features = build30Features(dtStr, voltage, reactive, s1, s2, s3);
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
      setCallCount((c) => {
        const next = c + 1;
        setCallLog((prev) => [{ id: next, ts: dtStr, pred: data.prediction_kw, ms: data.latency_ms }, ...prev].slice(0, 3));
        return next;
      });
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
    try {
      const res = await fetch(`${API_BASE}/sample`);
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setAheadTs(data.target_datetime);
      setAheadActual(data.actual_kw);
      setAheadFeatures(data.features);
      setPredKw(data.cached_hgb_pred_kw);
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
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: aheadFeatures }),
      });
      if (!res.ok) throw new Error(`API error ${res.status}`);
      const data = await res.json();
      setPredKw(data.prediction_kw);
      setLatencyMs(data.latency_ms);
      setModelName(data.model);
      setActualKw(aheadActual);
    } catch {
      setError(`Backend unreachable at ${API_BASE}.`);
    } finally {
      setLoading(false);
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
            onClick={() => {
              setTab("same_hour");
              setError("");
            }}
            className={`px-3 py-1.5 rounded transition-colors ${
              tab === "same_hour" ? "bg-amber-500 text-black" : "text-[#9CA3AF] hover:text-white"
            }`}
          >
            Any-Day/Time (88.13% R²)
          </button>
          <button
            onClick={() => {
              setTab("1h_ahead");
              setError("");
              if (!aheadFeatures) void loadAheadSample();
            }}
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
                      setActualKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Voltage (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={voltage}
                    onChange={(e) => {
                      setVoltage(Number(e.target.value));
                      setActualKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9CA3AF] font-mono">Global_reactive_power (kW)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={reactive}
                    onChange={(e) => {
                      setReactive(Number(e.target.value));
                      setActualKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-amber-400 font-mono">Sub_metering_1 — Kitchen (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s1}
                    onChange={(e) => {
                      setS1(Number(e.target.value));
                      setActualKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-cyan-400 font-mono">Sub_metering_2 — Laundry (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s2}
                    onChange={(e) => {
                      setS2(Number(e.target.value));
                      setActualKw(null);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-emerald-400 font-mono">Sub_metering_3 — Heater/AC (Wh)</span>
                  <input
                    type="number"
                    step="1"
                    value={s3}
                    onChange={(e) => {
                      setS3(Number(e.target.value));
                      setActualKw(null);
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
                  {["lag_1h", "lag_2h", "lag_24h", "lag_168h", "rolling_mean_3h", "rolling_mean_24h", "Voltage_t", "Sub_metering_1_t", "Sub_metering_3_t"].map(
                    (key) => (
                      <label key={key} className="space-y-1">
                        <span className="text-[#9CA3AF] font-mono">{key}</span>
                        <input
                          type="number"
                          step="0.01"
                          value={Number((aheadFeatures[key] ?? 0).toFixed(3))}
                          onChange={(e) =>
                            setAheadFeatures({ ...aheadFeatures, [key]: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-[#2B3444] bg-[#0B0D10] font-mono"
                        />
                      </label>
                    )
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#9CA3AF]">Start the FastAPI backend to load a 1h-ahead test sample.</p>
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
                  <span>#{c.id} · {c.ts}</span>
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
