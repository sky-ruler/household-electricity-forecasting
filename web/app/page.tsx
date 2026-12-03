import { loadMeta, loadTestMetrics } from "@/lib/data/loader";

export default function HomePage() {
  const meta = loadMeta();
  const metrics = loadTestMetrics();

  return (
    <div style={{ maxWidth: "72rem", margin: "0 auto", padding: "var(--space-8) var(--space-6)" }}>
      <section data-section="hero" style={{ marginBottom: "var(--space-8)" }}>
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          {meta.group} · {meta.dataset}
        </p>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-2xl)", margin: "0.35rem 0" }}>
          {meta.project}
        </h1>
        <p style={{ color: "var(--ink-muted)", maxWidth: "46rem" }}>
          Honest 1-hour-ahead forecasting across {meta.raw_rows.toLocaleString()} raw minute readings using{" "}
          {meta.num_features} leakage-free features.
        </p>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--space-6)",
            marginTop: "var(--space-4)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
          }}
        >
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Winner Test RMSE</div>
            <div className="meter-readout" style={{ fontSize: "var(--text-xl)", fontWeight: 600 }}>
              {meta.winner_test_rmse.toFixed(4)}
              <span className="unit">kW</span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Winner Test R²</div>
            <div className="meter-readout" style={{ fontSize: "var(--text-xl)", fontWeight: 600 }}>
              {meta.winner_test_r2.toFixed(4)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>Outage Blocks</div>
            <div className="meter-readout" style={{ fontSize: "var(--text-xl)", fontWeight: 600 }}>
              {meta.outage_blocks}
            </div>
          </div>
        </div>
      </section>

      <section data-section="test-summary">
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)" }}>
          Locked Test Metrics ({metrics.length} Models)
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.5rem" }}>Model</th>
                <th style={{ padding: "0.5rem" }}>MAE</th>
                <th style={{ padding: "0.5rem" }}>RMSE</th>
                <th style={{ padding: "0.5rem" }}>R²</th>
                <th style={{ padding: "0.5rem" }}>Adj R²</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => (
                <tr key={m.model} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.5rem" }}>{m.model}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.MAE.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.RMSE.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.R2.toFixed(4)}</td>
                  <td className="mono-tabular" style={{ padding: "0.5rem" }}>{m.Adjusted_R2.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
