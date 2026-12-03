import {
  loadFeatures,
  loadLeakage,
  loadMeta,
  loadPresentation,
  loadScenarioTraces,
} from "@/lib/data/loader";
import { HeroInstrument } from "@/components/HeroInstrument";
import { LeakageLab } from "@/components/LeakageLab";

export default function LeakagePage() {
  const meta = loadMeta();
  const leakage = loadLeakage();
  const features = loadFeatures();
  const beats = loadPresentation();
  const scenarios = loadScenarioTraces();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1rem" }}>
      <HeroInstrument meta={meta} leakage={leakage} beats={beats} scenarios={scenarios} />
      <LeakageLab leakage={leakage} features={features} scenarios={scenarios} />
    </div>
  );
}
