import { readFileSync } from "fs";
import path from "path";
import { z } from "zod";
import {
  FeatureSchema,
  ForecastPointSchema,
  GalleryItemSchema,
  LeakageSchema,
  MetaSchema,
  OutagesSchema,
  OverfitTracesSchema,
  PresentationBeatSchema,
  RunSchema,
  SameHourSummarySchema,
  ScenarioTraceSchema,
  SplitRowSchema,
  TestMetricSchema,
  VivaItemSchema,
} from "./schemas";

function readValidatedJson<T>(filename: string, schema: z.ZodType<T>): T {
  const filePath = path.join(process.cwd(), "public", "data", filename);
  const raw = readFileSync(filePath, "utf-8");
  return schema.parse(JSON.parse(raw));
}

export const loadMeta = () => readValidatedJson("meta.json", MetaSchema);
export const loadSplits = () => readValidatedJson("splits.json", z.array(SplitRowSchema));
export const loadOutages = () => readValidatedJson("outages.json", OutagesSchema);
export const loadLeakage = () => readValidatedJson("leakage.json", LeakageSchema);
export const loadFeatures = () => readValidatedJson("features.json", z.array(FeatureSchema));
export const loadRuns = () => readValidatedJson("runs.json", z.array(RunSchema));
export const loadTestMetrics = () => readValidatedJson("metrics_test.json", z.array(TestMetricSchema));
export const loadForecastTest = () => readValidatedJson("forecast_test.json", z.array(ForecastPointSchema));
export const loadScenarioTraces = () =>
  readValidatedJson("scenario_traces.json", z.record(z.string(), ScenarioTraceSchema));
export const loadOverfitTraces = () => readValidatedJson("overfit_traces.json", OverfitTracesSchema);
export const loadGallery = () => readValidatedJson("gallery.json", z.array(GalleryItemSchema));
export const loadViva = () => readValidatedJson("viva.json", z.array(VivaItemSchema));
export const loadPresentation = () => readValidatedJson("presentation.json", z.array(PresentationBeatSchema));
export const loadSameHourSummary = () => readValidatedJson("same_hour_summary.json", SameHourSummarySchema);
