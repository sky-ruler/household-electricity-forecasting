import assert from "node:assert/strict";
import {
  loadFeatures,
  loadForecastTest,
  loadGallery,
  loadLeakage,
  loadMeta,
  loadOutages,
  loadOverfitTraces,
  loadPresentation,
  loadRuns,
  loadScenarioTraces,
  loadSplits,
  loadTestMetrics,
  loadViva,
} from "../lib/data/loader";

function main() {
  const meta = loadMeta();
  const splits = loadSplits();
  const outages = loadOutages();
  const leakage = loadLeakage();
  const features = loadFeatures();
  const runs = loadRuns();
  const testMetrics = loadTestMetrics();
  const forecastTest = loadForecastTest();
  const scenarios = loadScenarioTraces();
  const overfit = loadOverfitTraces();
  const gallery = loadGallery();
  const viva = loadViva();
  const presentation = loadPresentation();

  assert.equal(meta.raw_rows, 2075259, "Expected 2,075,259 raw rows");
  assert.equal(meta.winner_test_r2, 0.608668, "Expected winner R2 = 0.608668");
  assert.equal(meta.winner_test_rmse, 0.444121, "Expected winner RMSE = 0.444121");
  assert.equal(outages.total_blocks, 71, "Expected 71 outage blocks");
  assert.equal(outages.blocks.length, 71, "Expected 71 outage block entries");
  assert.equal(runs.length, 120, "Expected 120 validation benchmark runs");
  assert.equal(testMetrics.length, 5, "Expected 5 final test metric rows");
  assert.equal(forecastTest.length, 4558, "Expected 4,558 test forecast points");
  assert.equal(features.length, 23, "Expected 23 engineered features");
  assert.equal(splits.length, 3, "Expected 3 chronological splits");
  assert.equal(leakage.experiments.length, 4, "Expected 4 leakage experiments");
  assert.equal(Object.keys(scenarios).length, 3, "Expected 3 scenario traces (A, B, C)");
  assert.equal(overfit.train_window.length, 168, "Expected 168h train overfit window");
  assert.equal(overfit.val_window.length, 168, "Expected 168h val overfit window");
  assert.equal(gallery.length, 6, "Expected 6 gallery figures");
  assert.equal(viva.length, 12, "Expected 12 viva Q&As");
  assert.equal(presentation.length, 5, "Expected 5 presentation beats");

  console.log("VERIFIED ALL 13 JSON ARTIFACTS:");
  console.log(`  meta         : R2=${meta.winner_test_r2}, RMSE=${meta.winner_test_rmse}, MAE=${meta.winner_test_mae}`);
  console.log(`  outages      : ${outages.total_blocks} blocks (${outages.total_missing_minutes} missing mins)`);
  console.log(`  runs         : ${runs.length} validation runs (top RMSE=${runs[0].rmse})`);
  console.log(`  forecast_test: ${forecastTest.length} points | features=${features.length}`);
  console.log(`  gallery/viva : ${gallery.length} figures | ${viva.length} viva Q&As | ${presentation.length} beats`);
}

main();
