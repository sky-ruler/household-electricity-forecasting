import {
  loadFeatures,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadPresentation,
  loadScenarioTraces,
  loadSplits,
  loadTestMetrics,
} from "@/lib/data/loader";
import { HeroInstrument } from "@/components/HeroInstrument";
import { DataOutages } from "@/components/DataOutages";
import { SplitMethod } from "@/components/SplitMethod";
import { LeakageLab } from "@/components/LeakageLab";

const SECTION_LINKS = [
  { href: "#hero", label: "0 · Hero" },
  { href: "#data-outages", label: "1 · Data & Outages" },
  { href: "#split-method", label: "2 · Split Method" },
  { href: "#leakage-lab", label: "3 · Leakage Lab" },
  { href: "#test-summary", label: "4 · Test Metrics" },
];

export default function HomePage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();
  const leakage = loadLeakage();
  const features = loadFeatures();
  const beats = loadPresentation();
  const scenarios = loadScenarioTraces();
  const metrics = loadTestMetrics();

  return (
    <div>
      {/* Section Navigation Rail */}
      <nav
        aria-label="Section Navigation"
        style={{
          maxWidth: "74rem",
          margin: "0 auto",
          padding: "var(--space-2) var(--space-6)",
          display: "flex",
          gap: "var(--space-3)",
          flexWrap: "wrap",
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

      <section
        id="test-summary"
        data-section="test-summary"
        style={{
          maxWidth: "74rem",
          margin: "0 auto",
          padding: "var(--space-8) var(--space-6)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)" }}>
          Locked Test Metrics ({metrics.length} Models · test_1h)
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.5rem" }}>Model</th>
                <th style={{ padding: "0.5rem" }}>MAE (kW)</th>
                <th style={{ padding: "0.5rem" }}>MSE (kW²)</th>
                <th style={{ padding: "0.5rem" }}>RMSE (kW)</th>
                <th style={{ padding: "0.5rem" }}>R²</th>
                <th style={{ padding: "0.5rem" }}>Adj R²</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => (
                <tr key={m.model} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.5rem" }}>{m.model}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.MAE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.MSE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.RMSE.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.R2.toFixed(6)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.Adjusted_R2.toFixed(6)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
