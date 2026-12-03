import Link from "next/link";
import { loadGallery, loadLeakage, loadMeta, loadOutages, loadSplits, loadViva } from "@/lib/data/loader";
import { VivaWorkspace } from "@/components/VivaWorkspace";

export default function VivaPage() {
  const viva = loadViva();
  const meta = loadMeta();
  const leakage = loadLeakage();
  const outages = loadOutages();
  const splits = loadSplits();
  const gallery = loadGallery();

  return (
    <div className="page-container page-enter" style={{ maxWidth: "64rem" }}>
      <div style={{ marginBottom: "0.6rem" }}>
        <Link
          href="/"
          className="mono-tabular"
          style={{ fontSize: "var(--text-xs)", color: "var(--accent)", textDecoration: "none" }}
        >
          ← Back to Overview
        </Link>
      </div>
      <VivaWorkspace
        viva={viva}
        meta={meta}
        leakage={leakage}
        outages={outages}
        splits={splits}
        gallery={gallery}
      />
    </div>
  );
}
