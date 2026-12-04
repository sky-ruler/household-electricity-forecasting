import { z } from "zod";

export const MetaSchema = z.object({
  project: z.string(),
  group: z.string(),
  dataset: z.string(),
  target: z.string(),
  raw_rows: z.number().int(),
  raw_columns: z.number().int(),
  raw_start: z.string(),
  raw_end: z.string(),
  missing_rows: z.number().int(),
  missing_pct: z.number(),
  outage_blocks: z.number().int(),
  global_intensity_corr: z.number(),
  num_features: z.number().int(),
  val_runs_count: z.number().int(),
  winner_model: z.string(),
  winner_test_mae: z.number(),
  winner_test_rmse: z.number(),
  winner_test_r2: z.number(),
  winner_test_adj_r2: z.number(),
});

export const SplitRowSchema = z.object({
  split: z.string(),
  raw_rows: z.number().int(),
  raw_start: z.string(),
  raw_end: z.string(),
  dropped_missing_mins: z.number().int(),
  valid_mins: z.number().int(),
  hourly_grid_rows: z.number().int(),
  valid_hourly_rows: z.number().int(),
  incomplete_or_outage_hours: z.number().int(),
  final_1h_ahead_rows: z.number().int(),
  dropped_for_lags_or_target: z.number().int(),
  final_target_start: z.string(),
  final_target_end: z.string(),
  num_features: z.number().int(),
  same_hour_rows: z.number().int(),
});

const DemoBreakSchema = z.object({
  target_datetime: z.string(),
  split: z.string(),
  lag_1h_valid: z.boolean(),
  lag_24h_valid: z.boolean(),
  lag_168h_valid: z.boolean(),
  reason: z.string(),
});

export const OutagesSchema = z.object({
  total_blocks: z.number().int(),
  total_missing_minutes: z.number().int(),
  row_policy: z.object({
    source: z.string(),
    code_rule: z.string(),
    description: z.string(),
  }),
  demo_breaks: z.object({
    lag_24h_blind: DemoBreakSchema,
    lag_168h_blind: DemoBreakSchema,
  }),
  blocks: z.array(
    z.object({
      rank: z.number().int(),
      start: z.string(),
      end: z.string(),
      minutes: z.number().int(),
      hours: z.number(),
    })
  ),
});

export const LeakageSchema = z.object({
  raw_pearson_global_intensity: z.number(),
  experiments: z.array(
    z.object({
      experiment: z.string(),
      n_features: z.number().int(),
      test_rows: z.number().int(),
      MAE: z.number(),
      MSE: z.number(),
      RMSE: z.number(),
      R2: z.number(),
      Adjusted_R2: z.number(),
    })
  ),
});

export const FeatureSchema = z.object({
  name: z.string(),
  group: z.string(),
  unit: z.string(),
  description: z.string(),
  train_mean: z.number(),
  train_median: z.number(),
  train_std: z.number(),
  train_min: z.number(),
  train_max: z.number(),
  corr_with_target: z.number(),
});

export const RunSchema = z.object({
  model_family: z.string(),
  feature_group: z.string(),
  n_features: z.number().int(),
  params: z.string(),
  fit_time_sec: z.number(),
  train_rmse: z.number(),
  train_r2: z.number(),
  mae: z.number(),
  mse: z.number(),
  rmse: z.number(),
  r2: z.number(),
  adjusted_r2: z.number(),
});

export const TestMetricSchema = z.object({
  model: z.string(),
  train_split: z.string(),
  test_rows: z.number().int(),
  n_features: z.number().int(),
  MAE: z.number(),
  MSE: z.number(),
  RMSE: z.number(),
  R2: z.number(),
  Adjusted_R2: z.number(),
});

export const ForecastPointSchema = z.object({
  target_datetime: z.string(),
  actual: z.number(),
  hgb_pred: z.number(),
  rf_pred: z.number(),
  features: z.record(z.string(), z.number()),
});

export const ScenarioTraceSchema = z.object({
  id: z.string(),
  description: z.string(),
  start: z.string(),
  end: z.string(),
  points: z.array(
    z.object({
      target_datetime: z.string(),
      actual: z.number(),
      hgb_pred: z.number(),
      rf_pred: z.number(),
    })
  ),
});

export const OverfitTracesSchema = z.object({
  unpruned_train_rmse: z.number(),
  unpruned_val_rmse: z.number(),
  pruned_train_rmse: z.number(),
  pruned_val_rmse: z.number(),
  pruned_tree: z.object({
    source: z.string(),
    feature_group: z.string(),
    params: z.string(),
    train_rmse: z.number(),
    val_rmse: z.number(),
    val_r2: z.number(),
    val_adjusted_r2: z.number(),
  }),
  train_window: z.array(
    z.object({
      target_datetime: z.string(),
      actual: z.number(),
      unpruned_pred: z.number(),
      pruned_pred: z.number(),
    })
  ),
  val_window: z.array(
    z.object({
      target_datetime: z.string(),
      actual: z.number(),
      unpruned_pred: z.number(),
      pruned_pred: z.number(),
    })
  ),
});

export const GalleryItemSchema = z.object({
  filename: z.string(),
  src: z.string(),
  title: z.string(),
  caption: z.string(),
});

export const VivaItemSchema = z.object({
  id: z.number().int(),
  topic: z.string(),
  q: z.string(),
  a: z.string(),
});

export const PresentationBeatSchema = z.object({
  beat: z.number().int(),
  title: z.string(),
  spoken_cue: z.string(),
  duration_hint_sec: z.number().int(),
  key_metric: z.string(),
});

export const SameHourSampleSchema = z.object({
  datetime: z.string(),
  actual: z.number(),
  pred: z.number(),
  features: z.record(z.string(), z.number()),
});

export const SameHourSummarySchema = z.object({
  model: z.string(),
  train_val_rows: z.number().int(),
  test_rows: z.number().int(),
  n_features: z.number().int(),
  features: z.array(z.string()),
  MAE: z.number(),
  MSE: z.number(),
  RMSE: z.number(),
  R2: z.number(),
  Adjusted_R2: z.number(),
  samples: z.array(SameHourSampleSchema),
});

export type MetaData = z.infer<typeof MetaSchema>;
export type SplitRow = z.infer<typeof SplitRowSchema>;
export type OutagesData = z.infer<typeof OutagesSchema>;
export type LeakageData = z.infer<typeof LeakageSchema>;
export type FeatureInfo = z.infer<typeof FeatureSchema>;
export type ValRun = z.infer<typeof RunSchema>;
export type TestMetric = z.infer<typeof TestMetricSchema>;
export type ForecastPoint = z.infer<typeof ForecastPointSchema>;
export type OverfitTraces = z.infer<typeof OverfitTracesSchema>;
export type GalleryItem = z.infer<typeof GalleryItemSchema>;
export type VivaItem = z.infer<typeof VivaItemSchema>;
export type PresentationBeat = z.infer<typeof PresentationBeatSchema>;
export type SameHourSummary = z.infer<typeof SameHourSummarySchema>;
