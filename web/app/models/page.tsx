import {
  loadForecastTest,
  loadOverfitTraces,
  loadRuns,
  loadSameHourSummary,
  loadTestMetrics,
} from "@/lib/data/loader";
import { ModelsWorkspace, type NaiveBaselineStats } from "@/components/ModelsWorkspace";

function computeNaiveBaseline(): NaiveBaselineStats {
  const forecast = loadForecastTest();
  let count = 0;
  let sumAbs = 0;
  let sumSq = 0;
  let sumActual = 0;

  for (const p of forecast) {
    const pred = p.features["lag_1h"];
    if (typeof pred !== "number" || Number.isNaN(pred)) continue;
    const err = p.actual - pred;
    sumAbs += Math.abs(err);
    sumSq += err * err;
    sumActual += p.actual;
    count += 1;
  }

  const meanActual = count > 0 ? sumActual / count : 0;
  let sst = 0;
  for (const p of forecast) {
    const pred = p.features["lag_1h"];
    if (typeof pred !== "number" || Number.isNaN(pred)) continue;
    const d = p.actual - meanActual;
    sst += d * d;
  }

  return {
    count,
    mae: count > 0 ? sumAbs / count : 0,
    rmse: count > 0 ? Math.sqrt(sumSq / count) : 0,
    r2: sst > 0 ? 1 - sumSq / sst : 0,
  };
}

export default function ModelsPage() {
  const runs = loadRuns();
  const overfit = loadOverfitTraces();
  const metrics = loadTestMetrics();
  const naiveBaseline = computeNaiveBaseline();
  const sameHour = loadSameHourSummary();

  return (
    <div className="page-container page-enter" style={{ paddingTop: "1.5rem" }}>
      <ModelsWorkspace metrics={metrics} runs={runs} overfit={overfit} naiveBaseline={naiveBaseline} sameHour={sameHour} />
    </div>
  );
}
