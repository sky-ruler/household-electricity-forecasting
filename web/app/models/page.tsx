import { loadOverfitTraces, loadRuns, loadTestMetrics } from "@/lib/data/loader";
import { Benchmark } from "@/components/Benchmark";
import { Leaderboard } from "@/components/Leaderboard";

export default function ModelsPage() {
  const runs = loadRuns();
  const overfit = loadOverfitTraces();
  const metrics = loadTestMetrics();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1rem" }}>
      <Benchmark runs={runs} overfit={overfit} />
      <Leaderboard metrics={metrics} />
    </div>
  );
}
