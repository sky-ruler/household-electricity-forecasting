import { loadOverfitTraces, loadRuns, loadTestMetrics } from "@/lib/data/loader";
import { ModelsWorkspace } from "@/components/ModelsWorkspace";

export default function ModelsPage() {
  const runs = loadRuns();
  const overfit = loadOverfitTraces();
  const metrics = loadTestMetrics();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1.5rem" }}>
      <ModelsWorkspace metrics={metrics} runs={runs} overfit={overfit} />
    </div>
  );
}
