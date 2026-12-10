"use client";

import { useState } from "react";
import { CheckCircle2, Search } from "lucide-react";

const VIVA_QA = [
  {
    q: "Why did we split chronologically (70/15/15) instead of a random train_test_split?",
    a: "Random shuffling leaks future hours into the training set and lets lag features memorize adjacent minutes. Splitting chronologically ensures the model only learns from past data and is tested on unseen future data.",
  },
  {
    q: "Why is Global_intensity removed from our honest models?",
    a: "In AC circuits, active power follows P ≈ V × I / 1000. Keeping same-timestamp Global_intensity lets even a linear model reconstruct Global_active_power with 0.9991 R² — that is physical-formula leakage, not consumption forecasting.",
  },
  {
    q: "How does the Any-Day/Time model reach 88.13% R² honestly?",
    a: "It uses 30 engineered features (Voltage, Global_reactive_power, Sub_metering_1/2/3, sub-meter ratios, active flags, log1p transforms, and cyclical calendar features) with a 4-model VotingRegressor (HGB + ExtraTrees + RandomForest + MLP) trained on log1p(y) — with zero Global_intensity.",
  },
  {
    q: "Why is 1-hour-ahead forecasting 60.87% R² while Any-Day/Time is 88.13% R²?",
    a: "For a single house, sudden appliance turn-ons in the next 60 minutes (like an oven or washing machine) cannot be known 1 hour earlier. Same-hour estimation knows the sub-meter readings at that hour, while 1h-ahead only uses past lags.",
  },
  {
    q: "Why did we drop '?' rows instead of interpolating across meter outages?",
    a: "The dataset has 71 contiguous outage blocks lasting up to 120.4 hours (5 days). Interpolating across 5-day blackouts would invent thousands of fake readings. We require ≥ 30 valid minutes per hour on a strictly contiguous hourly grid.",
  },
  {
    q: "Why include Adjusted R² alongside MAE, MSE, RMSE, and R²?",
    a: "Adjusted R² is explicitly required by our Group G.N-9 brief and penalizes adding unhelpful features, proving that our engineered feature groups genuinely improve generalization.",
  },
];

const CHECKLIST = [
  "Raw UCI ID 235 dataset untouched (2,075,259 rows)",
  "Chronological 70% / 15% / 15% split before any cleaning or scaling",
  "No future leakage & Global_intensity leakage proof documented",
  "All 5 metrics computed: MAE, MSE, RMSE, R², Adjusted R²",
  "All 6 required plots generated with labelled axes & units",
  "Reproducible code with fixed random_state=42",
];

const LIMITATIONS = [
  "Single household in Sceaux, France (2006–2010) — does not generalize directly to other climates or building sizes.",
  "No weather or occupancy sensors (temperature/holidays are not in UCI ID 235).",
  "71 meter outage gaps (up to 120.4 hours) reduce usable boundary rows around blackouts.",
];

export default function VivaPage() {
  const [query, setQuery] = useState("");
  const filtered = VIVA_QA.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Viva Prep, Limitations & Checklist</h1>
        <p className="text-sm text-[#9CA3AF]">
          Plain-English explanations for every design decision, honest limitations, and teacher requirements.
        </p>
      </div>

      {/* Searchable Viva Q&A */}
      <section className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search viva questions..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-[#2B3444] bg-[#12161C] text-xs"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div key={item.q} className="p-4 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-2">
              <h2 className="text-sm font-semibold text-amber-400">{item.q}</h2>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Checklist + Limitations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-3">
          <h2 className="text-sm font-semibold">Teacher Checklist</h2>
          <ul className="space-y-2 text-xs text-[#9CA3AF]">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2530] bg-[#12161C] space-y-3">
          <h2 className="text-sm font-semibold">Recorded Limitations</h2>
          <ul className="space-y-2 text-xs text-[#9CA3AF] list-disc pl-4">
            {LIMITATIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
