import { loadLeakage, loadMeta, loadOutages, loadSplits } from "@/lib/data/loader";
import { OverviewClient } from "@/components/OverviewClient";

export default function HomePage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();
  const leakage = loadLeakage();

  return <OverviewClient meta={meta} outages={outages} splits={splits} leakage={leakage} />;
}
