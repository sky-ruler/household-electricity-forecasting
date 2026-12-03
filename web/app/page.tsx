import {
  loadFeatures,
  loadLeakage,
  loadMeta,
  loadPresentation,
  loadScenarioTraces,
  loadTestMetrics,
} from "@/lib/data/loader";
import { HeroInstrument } from "@/components/HeroInstrument";
import { LeakageLab } from "@/components/LeakageLab";

export default function HomePage() {
  const meta = loadMeta();
  const leakage = loadLeakage();
  const features = loadFeatures();
  const beats = loadPresentation();
  const scenarios = loadScenarioTraces();
  const metrics = loadTestMetrics();

  return (
    <div>
      <HeroInstrument meta={meta} leakage={leakage} beats={beats} scenarios={scenarios} />
      <LeakageLab leakage={leakage} features={features} scenarios={scenarios} />

      <section
        data-section="test-summary"
        style={{ maxWidth: "74rem", margin: "0 auto", padding: "0 var(--space-6) var(--space-8)" }}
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
