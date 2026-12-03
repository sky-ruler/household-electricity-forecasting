import {
  loadFeatures,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadSplits,
  loadTestMetrics,
} from "@/lib/data/loader";
import { OverviewClient } from "@/components/OverviewClient";

export default function HomePage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();
  const leakage = loadLeakage();
  const metrics = loadTestMetrics();
  const features = loadFeatures();

  return (
    <OverviewClient
      meta={meta}
      outages={outages}
      splits={splits}
      leakage={leakage}
      metrics={metrics}
      features={features}
    />
  );
}
