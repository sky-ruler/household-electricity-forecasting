import {
  loadFeatures,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadOverfitTraces,
  loadSameHourSummary,
  loadSplits,
  loadTestMetrics,
} from "@/lib/data/loader";
import { FaqsClient } from "@/components/FaqsClient";

export default function FaqsPage() {
  const meta = loadMeta();
  const splits = loadSplits();
  const outages = loadOutages();
  const leakage = loadLeakage();
  const metrics = loadTestMetrics();
  const features = loadFeatures();
  const overfit = loadOverfitTraces();
  const sameHour = loadSameHourSummary();

  return (
    <FaqsClient
      meta={meta}
      splits={splits}
      outages={outages}
      leakage={leakage}
      metrics={metrics}
      features={features}
      overfit={overfit}
      sameHour={sameHour}
    />
  );
}
