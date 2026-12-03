import {
  loadFeatures,
  loadForecastTest,
  loadGallery,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadOverfitTraces,
  loadPresentation,
  loadRuns,
  loadScenarioTraces,
  loadSplits,
  loadTestMetrics,
  loadViva,
} from "@/lib/data/loader";
import { HeroInstrument } from "@/components/HeroInstrument";
import { DataOutages } from "@/components/DataOutages";
import { SplitMethod } from "@/components/SplitMethod";
import { LeakageLab } from "@/components/LeakageLab";
import { Benchmark } from "@/components/Benchmark";
import { Leaderboard } from "@/components/Leaderboard";
import { ForecastLab } from "@/components/ForecastLab";
import { GalleryViva } from "@/components/GalleryViva";
import { CommandPalette } from "@/components/CommandPalette";

const SECTION_LINKS = [
  { href: "#hero", label: "0 · Hero" },
  { href: "#data-outages", label: "1 · Data & Outages" },
  { href: "#split-method", label: "2 · Split Method" },
  { href: "#leakage-lab", label: "3 · Leakage Lab" },
  { href: "#benchmark", label: "4 · Benchmark" },
  { href: "#leaderboard", label: "5 · Leaderboard" },
  { href: "#forecast-lab", label: "6 · Forecast Lab" },
  { href: "#gallery-viva", label: "7 · Gallery & Viva" },
];

export default function HomePage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();
  const leakage = loadLeakage();
  const features = loadFeatures();
  const beats = loadPresentation();
  const scenarios = loadScenarioTraces();
  const runs = loadRuns();
  const overfit = loadOverfitTraces();
  const metrics = loadTestMetrics();
  const forecast = loadForecastTest();
  const gallery = loadGallery();
  const viva = loadViva();

  return (
    <div>
      <CommandPalette viva={viva} />

      {/* Section Navigation Rail */}
      <nav
        aria-label="Section Navigation"
        style={{
          maxWidth: "74rem",
          margin: "0 auto",
          padding: "var(--space-2) var(--space-6)",
          display: "flex",
          gap: "var(--space-2)",
          flexWrap: "wrap",
          alignItems: "center",
          borderBottom: "1px solid var(--border)",
        }}
      >
        {SECTION_LINKS.map((lnk) => (
          <a
            key={lnk.href}
            href={lnk.href}
            className="mono-tabular"
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--ink-muted)",
              textDecoration: "none",
              padding: "0.2rem 0.45rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
            }}
          >
            {lnk.label}
          </a>
        ))}
        <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", marginLeft: "auto" }}>
          Press / for Viva Q&amp;A
        </span>
      </nav>

      <div id="hero">
        <HeroInstrument meta={meta} leakage={leakage} beats={beats} scenarios={scenarios} />
      </div>
      <div id="data-outages">
        <DataOutages meta={meta} outages={outages} splits={splits} />
      </div>
      <div id="split-method">
        <SplitMethod splits={splits} />
      </div>
      <div id="leakage-lab">
        <LeakageLab leakage={leakage} features={features} scenarios={scenarios} />
      </div>
      <div id="benchmark">
        <Benchmark runs={runs} overfit={overfit} />
      </div>
      <div id="leaderboard">
        <Leaderboard metrics={metrics} />
      </div>
      <div id="forecast-lab">
        <ForecastLab forecast={forecast} features={features} />
      </div>
      <div id="gallery-viva">
        <GalleryViva gallery={gallery} viva={viva} />
      </div>
    </div>
  );
}
