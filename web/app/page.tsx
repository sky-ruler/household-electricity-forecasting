import {
  loadFeatures,
  loadForecastTest,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadSameHourSummary,
  loadSplits,
  loadTestMetrics,
} from "@/lib/data/loader";
import { OverviewClient, type TypicalDayProfile } from "@/components/OverviewClient";

function computeTypicalDay(): TypicalDayProfile {
  const forecast = loadForecastTest();
  const wdSums = Array(24).fill(0);
  const wdCounts = Array(24).fill(0);
  const weSums = Array(24).fill(0);
  const weCounts = Array(24).fill(0);

  for (const p of forecast) {
    const hr = Math.round(p.features["hour"] ?? Number(p.target_datetime.slice(11, 13)));
    const isWeekend = (p.features["is_weekend"] ?? 0) >= 0.5;
    if (hr >= 0 && hr < 24) {
      if (isWeekend) {
        weSums[hr] += p.actual;
        weCounts[hr] += 1;
      } else {
        wdSums[hr] += p.actual;
        wdCounts[hr] += 1;
      }
    }
  }

  return {
    weekday: wdSums.map((s, h) => (wdCounts[h] > 0 ? Number((s / wdCounts[h]).toFixed(3)) : 0)),
    weekend: weSums.map((s, h) => (weCounts[h] > 0 ? Number((s / weCounts[h]).toFixed(3)) : 0)),
    testHours: forecast.length,
  };
}

export default function HomePage() {
  const meta = loadMeta();
  const outages = loadOutages();
  const splits = loadSplits();
  const leakage = loadLeakage();
  const metrics = loadTestMetrics();
  const features = loadFeatures();
  const typicalDay = computeTypicalDay();
  const sameHour = loadSameHourSummary();

  return (
    <OverviewClient
      meta={meta}
      outages={outages}
      splits={splits}
      leakage={leakage}
      metrics={metrics}
      features={features}
      typicalDay={typicalDay}
      sameHourR2={sameHour.R2}
      sameHourRmse={sameHour.RMSE}
    />
  );
}
