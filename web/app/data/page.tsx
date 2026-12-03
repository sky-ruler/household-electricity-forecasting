import { loadMeta, loadOutages, loadSplits } from "@/lib/data/loader";
import { DataWorkspace } from "@/components/DataWorkspace";

export default function DataPage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1.5rem" }}>
      <DataWorkspace meta={meta} outages={outages} splits={splits} />
    </div>
  );
}
