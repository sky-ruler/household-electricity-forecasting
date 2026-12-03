import Link from "next/link";
import { loadLeakage, loadMeta, loadViva } from "@/lib/data/loader";
import { CommandPalette } from "@/components/CommandPalette";
import { CopyVivaSummary } from "@/components/CopyVivaSummary";

export default function VivaPage() {
  const viva = loadViva();
  const meta = loadMeta();
  const leakage = loadLeakage();

  return (
    <div className="page-container page-enter" style={{ maxWidth: "60rem" }}>
      <CommandPalette viva={viva} />
      <div
        style={{
          marginBottom: "var(--space-6)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "var(--space-4)",
        }}
      >
        <div>
          <Link
            href="/"
            className="mono-tabular"
            style={{ fontSize: "var(--text-xs)", color: "var(--accent)", textDecoration: "none" }}
          >
            ← Back to Overview
          </Link>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-2xl)", margin: "0.4rem 0" }}>
            Viva Q&amp;A Reference ({viva.length} Questions)
          </h1>
          <p style={{ color: "var(--ink-muted)", margin: 0 }}>
            Group G.N-9 · Plain-language answers backed by verified measurements. Press <kbd>/</kbd> anywhere to search.
          </p>
        </div>

        <CopyVivaSummary meta={meta} leakage={leakage} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
        {viva.map((item) => (
          <article
            key={item.id}
            style={{
              padding: "var(--space-4)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)" }}>
              Q{item.id} · {item.topic}
            </div>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-lg)", margin: "0.3rem 0" }}>
              {item.q}
            </h2>
            <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>{item.a}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
