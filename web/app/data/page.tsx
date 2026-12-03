import { loadMeta, loadOutages, loadSplits } from "@/lib/data/loader";
import { DataOutages } from "@/components/DataOutages";
import { SplitMethod } from "@/components/SplitMethod";

export default function DataPage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1rem" }}>
      <DataOutages meta={meta} outages={outages} splits={splits} />
      <SplitMethod splits={splits} />
    </div>
  );
}
