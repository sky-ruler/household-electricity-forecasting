"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Search } from "lucide-react";

const VIVA_QA = [
  {
    topic: "Splitting",
    q: "Why did we split chronologically (70/15/15) instead of a random train_test_split?",
    a: "Random shuffling leaks future hours into the training set and lets lag features memorize adjacent minutes. Splitting chronologically on the raw 2,075,259-row timeline ensures the model trains only on past data and is evaluated once on unseen future data.",
    link: "/data",
    linkLabel: "See Split Timeline",
  },
  {
    topic: "Leakage",
    q: "Why is Global_intensity removed from our honest models?",
    a: "In AC circuits, active power follows P ≈ V × I / 1000. Keeping same-timestamp Global_intensity lets even a simple LinearRegression reconstruct Global_active_power with 0.999113 R² — that is physical-formula leakage, not consumption prediction.",
    link: "/data",
    linkLabel: "Try Leakage Simulator",
  },
  {
    topic: "Models",
    q: "How does the Any-Day/Time model reach 88.13% R² honestly?",
    a: "It engineers 30 features from Voltage, Global_reactive_power, Sub_metering_1/2/3 (sums, ratios, active flags, log1p transforms), and cyclical calendar encodings, then combines HistGradientBoosting, ExtraTrees, RandomForest, and MLP in a VotingRegressor trained on log1p(y) — with zero Global_intensity.",
    link: "/models",
    linkLabel: "Inspect 3D Model View",
  },
  {
    topic: "Models",
    q: "Why is 1-hour-ahead forecasting 60.87% R² while Any-Day/Time is 88.13% R²?",
    a: "For a single household, sudden appliance turn-ons in the next 60 minutes (e.g., turning on an oven or washing machine) cannot be known 1 hour earlier. Same-hour estimation knows the sub-meter readings at that hour, whereas 1h-ahead relies strictly on past lags.",
    link: "/predict",
    linkLabel: "Compare Both Predictors",
  },
  {
    topic: "Preprocessing",
    q: "Why did we drop '?' rows instead of interpolating across meter outages?",
    a: "Stage 3 audit found 71 contiguous outage blocks lasting up to 120.4 hours (5 days). Linearly interpolating across 5-day blackouts would invent thousands of fake readings. Requiring ≥ 30 valid minutes per hour on a contiguous grid prevents lags from jumping across blackouts.",
    link: "/data",
    linkLabel: "View Outage Counts",
  },
  {
    topic: "Metrics",
    q: "Why include Adjusted R² alongside MAE, MSE, RMSE, and R²?",
    a: "Adjusted R² is explicitly required in Group G.N-9's project brief and penalizes adding unhelpful features, proving that our F1 → F2 → F3 → F4 feature additions genuinely improve generalization.",
    link: "/models",
    linkLabel: "View F1→F4 Progression",
  },
];

const TOPICS = ["All", "Splitting", "Leakage", "Models", "Preprocessing", "Metrics"];

const CHECKLIST = [
  "Raw UCI ID 235 dataset untouched (2,075,259 rows)",
  "Chronological 70% / 15% / 15% split before any cleaning or scaling",
  "No future leakage & Global_intensity leakage proof documented",
  "All 5 metrics computed: MAE, MSE, RMSE, R², Adjusted R²",
  "All 6 required plots generated with labelled axes & units",
  "Reproducible code with fixed random_state=42",
];

const LIMITATIONS = [
  "Single household in Sceaux, France (2006–2010) — patterns do not generalize directly to other climates or building sizes.",
  "No weather or occupancy sensors (ambient temperature and holidays are absent from UCI ID 235).",
  "71 meter outage gaps (up to 120.4 hours) reduce usable boundary rows around blackouts.",
];

export default function VivaPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const filtered = VIVA_QA.filter((item) => {
    const matchesTopic = topic === "All" || item.topic === topic;
    const matchesQuery =
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase());
    return matchesTopic && matchesQuery;
  });

  return (
    <div className="space-y-12">
      <header className="space-y-2 border-b border-[#1E2530] pb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-balance">
          Viva Prep, Limitations & Teacher Checklist
        </h1>
        <p className="text-sm text-[#9CA3AF] max-w-[65ch] text-balance">
          Plain-English explanations for every design choice, honest limitations, and teacher requirements.
        </p>
      </header>

      {/* Split-Pane Topic Rail + Accordion Q&A */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search viva questions..."
              aria-label="Search viva questions"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#2B3444] bg-[#12161C] text-xs"
            />
          </div>

          <div className="flex flex-wrap lg:flex-col gap-1.5">
            {TOPICS.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTopic(t);
                  setOpenIndex(0);
                }}
                className={`text-left px-3 py-2 rounded-lg text-xs font-mono transition-colors ${
                  topic === t
                    ? "bg-[#1A2029] text-amber-400 border border-[#2B3444]"
                    : "text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#12161C]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 divide-y divide-[#1E2530] rounded-xl border border-[#1E2530] bg-[#12161C]">
          {filtered.length === 0 ? (
            <div className="p-6 text-xs text-[#9CA3AF]">No viva questions match &ldquo;{query}&rdquo;.</div>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="p-4 sm:p-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full flex items-start justify-between gap-4 text-left"
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-mono text-amber-400">{item.topic}</span>
                      <h2 className="text-sm font-semibold text-[#F3F4F6]">{item.q}</h2>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#9CA3AF] transition-transform mt-1 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-[#1E2530] space-y-2.5">
                      <p className="text-sm text-[#D1D5DB] leading-relaxed max-w-[56ch] text-pretty">{item.a}</p>
                      <Link
                        href={item.link}
                        className="inline-block text-xs font-mono text-emerald-400 hover:underline"
                      >
                        → {item.linkLabel}
                      </Link>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Two-Column Ledger: Checklist & Limitations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-[#1E2530] pt-8">
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Teacher Checklist</h2>
          <ul className="divide-y divide-[#1E2530] border-y border-[#1E2530] text-xs text-[#D1D5DB]">
            {CHECKLIST.map((item) => (
              <li key={item} className="py-2.5 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold">Recorded Limitations</h2>
          <ul className="divide-y divide-[#1E2530] border-y border-[#1E2530] text-xs text-[#9CA3AF]">
            {LIMITATIONS.map((item, idx) => (
              <li key={item} className="py-2.5 flex items-start gap-3">
                <span className="font-mono text-amber-400 shrink-0">0{idx + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
