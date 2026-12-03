"""
Stage 4: Leakage-Free Chronological Splitting, Cleaning, Hourly Resampling & Feature Engineering
Group G.N-9 — Project 9: Household Electricity Consumption Prediction (UCI ID 235)
"""

from pathlib import Path
import numpy as np
import pandas as pd

RAW_PATH = Path("household_power_consumption.txt")
PROCESSED_DIR = Path("data/processed")
SUMMARY_CSV = Path("outputs/tables/02_split_and_feature_summary.csv")

PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
SUMMARY_CSV.parent.mkdir(parents=True, exist_ok=True)

MEAN_COLS = [
    "Global_active_power",
    "Global_reactive_power",
    "Voltage",
    "Global_intensity",
]
SUM_COLS = [
    "Sub_metering_1",
    "Sub_metering_2",
    "Sub_metering_3",
]
NUMERIC_COLS = MEAN_COLS + SUM_COLS

FEATURE_METADATA = [
    ("lag_1h", "kW", "Global_active_power at hour t (1h before target t+1h)"),
    ("lag_2h", "kW", "Global_active_power at hour t-1h (2h before target t+1h)"),
    ("lag_3h", "kW", "Global_active_power at hour t-2h (3h before target t+1h)"),
    ("lag_24h", "kW", "Global_active_power at hour t-23h (24h before target t+1h)"),
    ("lag_168h", "kW", "Global_active_power at hour t-167h (7 days before target t+1h)"),
    ("rolling_mean_3h", "kW", "3-hour rolling mean ending at hour t"),
    ("rolling_std_3h", "kW", "3-hour rolling std ending at hour t"),
    ("rolling_mean_24h", "kW", "24-hour rolling mean ending at hour t"),
    ("Voltage_t", "V", "Hourly mean Voltage at hour t"),
    ("Global_reactive_power_t", "kW", "Hourly mean Global_reactive_power at hour t"),
    ("Sub_metering_1_t", "Wh", "Hourly sum Sub_metering_1 (kitchen) at hour t"),
    ("Sub_metering_2_t", "Wh", "Hourly sum Sub_metering_2 (laundry) at hour t"),
    ("Sub_metering_3_t", "Wh", "Hourly sum Sub_metering_3 (water heater/AC) at hour t"),
    ("hour", "0-23", "Hour of day for target timestamp t+1h"),
    ("day_of_week", "0-6", "Day of week (Mon=0..Sun=6) for target timestamp t+1h"),
    ("month", "1-12", "Month of year for target timestamp t+1h"),
    ("is_weekend", "0/1", "1 if target timestamp t+1h is Sat/Sun else 0"),
    ("hour_sin", "[-1,1]", "Sine encoding of target hour (24h cycle)"),
    ("hour_cos", "[-1,1]", "Cosine encoding of target hour (24h cycle)"),
    ("dow_sin", "[-1,1]", "Sine encoding of target day_of_week (7d cycle)"),
    ("dow_cos", "[-1,1]", "Cosine encoding of target day_of_week (7d cycle)"),
    ("month_sin", "[-1,1]", "Sine encoding of target month (12m cycle)"),
    ("month_cos", "[-1,1]", "Cosine encoding of target month (12m cycle)"),
]


def resample_split_to_1h(df_split: pd.DataFrame, split_name: str) -> tuple[pd.DataFrame, dict]:
    """
    Drop '?' rows inside the split, resample to 1h requiring >= 30 valid minutes per hour,
    and reindex onto a strictly contiguous hourly time grid so lags never jump across outages.
    """
    raw_rows = len(df_split)
    raw_start = df_split.index.min()
    raw_end = df_split.index.max()

    # Drop '?' (NaN) minute rows within this split only
    df_clean = df_split.dropna(subset=NUMERIC_COLS)
    dropped_missing_mins = raw_rows - len(df_clean)

    # Hourly resampling: means for power/voltage/intensity, sums for sub-metering Wh
    resampler = df_clean.resample("1h")
    counts = resampler["Global_active_power"].count()

    hourly_means = resampler[MEAN_COLS].mean()
    hourly_means[counts < 30] = np.nan

    hourly_sums = resampler[SUM_COLS].sum(min_count=30)

    hourly = pd.concat([hourly_means, hourly_sums], axis=1)

    # Enforce strictly contiguous hourly grid from first hour to last hour in this split
    full_grid = pd.date_range(hourly.index.min(), hourly.index.max(), freq="1h")
    hourly = hourly.reindex(full_grid)
    hourly.index.name = "datetime"

    total_grid_hours = len(hourly)
    valid_hours = int(hourly["Global_active_power"].notna().sum())
    incomplete_or_missing_hours = total_grid_hours - valid_hours

    print(
        f"  [{split_name}] Raw mins: {raw_rows:,} ({raw_start} -> {raw_end}) | "
        f"Dropped '?' mins: {dropped_missing_mins:,} | Valid mins: {len(df_clean):,}"
    )
    print(
        f"  [{split_name}] Hourly grid: {total_grid_hours:,} hrs | "
        f"Valid (>=30 mins): {valid_hours:,} hrs | "
        f"Incomplete/outage (<30 mins): {incomplete_or_missing_hours:,} hrs"
    )

    stats = {
        "split": split_name,
        "raw_rows": raw_rows,
        "raw_start": str(raw_start),
        "raw_end": str(raw_end),
        "dropped_missing_mins": dropped_missing_mins,
        "valid_mins": len(df_clean),
        "hourly_grid_rows": total_grid_hours,
        "valid_hourly_rows": valid_hours,
        "incomplete_or_outage_hours": incomplete_or_missing_hours,
    }
    return hourly, stats


def build_1h_ahead_features(hourly: pd.DataFrame) -> pd.DataFrame:
    """
    Build 1-hour-ahead forecasting features on a strictly contiguous hourly grid.
    Row index is hour t; target is Global_active_power at t+1h.
    """
    df = pd.DataFrame(index=hourly.index)

    # Target at t + 1h
    df["target_next_1h"] = hourly["Global_active_power"].shift(-1)

    # Autoregressive lags of Global_active_power (relative to target t+1h)
    df["lag_1h"] = hourly["Global_active_power"]
    df["lag_2h"] = hourly["Global_active_power"].shift(1)
    df["lag_3h"] = hourly["Global_active_power"].shift(2)
    df["lag_24h"] = hourly["Global_active_power"].shift(23)
    df["lag_168h"] = hourly["Global_active_power"].shift(167)

    # Rolling statistics ending at hour t (strictly past relative to t+1h)
    df["rolling_mean_3h"] = hourly["Global_active_power"].rolling(window=3, min_periods=3).mean()
    df["rolling_std_3h"] = hourly["Global_active_power"].rolling(window=3, min_periods=3).std()
    df["rolling_mean_24h"] = hourly["Global_active_power"].rolling(window=24, min_periods=24).mean()

    # Past electrical & sub-metering features at hour t (excluding Global_intensity)
    df["Voltage_t"] = hourly["Voltage"]
    df["Global_reactive_power_t"] = hourly["Global_reactive_power"]
    df["Sub_metering_1_t"] = hourly["Sub_metering_1"]
    df["Sub_metering_2_t"] = hourly["Sub_metering_2"]
    df["Sub_metering_3_t"] = hourly["Sub_metering_3"]

    # Calendar & cyclical features for TARGET timestamp (t + 1h)
    target_dt = hourly.index + pd.Timedelta(hours=1)
    df["target_datetime"] = target_dt
    df["hour"] = target_dt.hour
    df["day_of_week"] = target_dt.dayofweek
    df["month"] = target_dt.month
    df["is_weekend"] = (target_dt.dayofweek >= 5).astype(int)

    df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24.0)
    df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24.0)
    df["dow_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7.0)
    df["dow_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7.0)
    df["month_sin"] = np.sin(2 * np.pi * df["month"] / 12.0)
    df["month_cos"] = np.cos(2 * np.pi * df["month"] / 12.0)

    # Drop any row with NaN in features or target (boundary or outage-adjacent rows)
    feature_cols = [c for c, _, _ in FEATURE_METADATA]
    clean = df.dropna(subset=feature_cols + ["target_next_1h"]).copy()
    return clean


def build_same_hour_dataset(hourly: pd.DataFrame) -> pd.DataFrame:
    """
    Build clean same-hour estimation dataset for Stage 6 leakage demonstration
    (comparing same-hour prediction WITH Global_intensity vs WITHOUT Global_intensity).
    """
    clean = hourly.dropna(subset=NUMERIC_COLS).copy()
    clean["hour"] = clean.index.hour
    clean["day_of_week"] = clean.index.dayofweek
    clean["month"] = clean.index.month
    clean["is_weekend"] = (clean.index.dayofweek >= 5).astype(int)
    clean["hour_sin"] = np.sin(2 * np.pi * clean["hour"] / 24.0)
    clean["hour_cos"] = np.cos(2 * np.pi * clean["hour"] / 24.0)
    return clean


def main() -> None:
    print("=== STEP A: RAW PARSE ===")
    df = pd.read_csv(
        RAW_PATH,
        sep=";",
        na_values=["?"],
        low_memory=False,
    )
    assert len(df) == 2_075_259, f"Expected 2,075,259 rows, got {len(df)}"
    df["Datetime"] = pd.to_datetime(df["Date"] + " " + df["Time"], format="%d/%m/%Y %H:%M:%S")
    df = df.set_index("Datetime").drop(columns=["Date", "Time"])
    for col in NUMERIC_COLS:
        df[col] = df[col].astype("float32")
    print(f"Loaded {len(df):,} rows | Memory footprint: {df.memory_usage(deep=True).sum() / (1024**2):.2f} MB")

    print("\n=== STEP B: CHRONOLOGICAL SPLIT (70% / 15% / 15%) ON RAW TIMELINE ===")
    n = len(df)
    train_end = int(n * 0.70)
    val_end = int(n * 0.85)

    raw_splits = {
        "train": df.iloc[:train_end],
        "val": df.iloc[train_end:val_end],
        "test": df.iloc[val_end:],
    }
    for name, s in raw_splits.items():
        print(f"  {name:5s}: {len(s):>9,} rows ({len(s)/n*100:.2f}%) | {s.index.min()} -> {s.index.max()}")

    print("\n=== STEP C: MISSING-VALUE DROP & HOURLY RESAMPLING (min_count=30) ===")
    hourly_splits = {}
    summary_rows = []
    for name, s in raw_splits.items():
        hourly, stats = resample_split_to_1h(s, name)
        hourly_splits[name] = hourly
        summary_rows.append(stats)

    print("\n=== STEP D: LEAKAGE-FREE 1H-AHEAD FEATURE ENGINEERING ===")
    feature_cols = [c for c, _, _ in FEATURE_METADATA]
    for i, (name, hourly) in enumerate(hourly_splits.items()):
        feat_df = build_1h_ahead_features(hourly)
        out_path = PROCESSED_DIR / f"{name}_1h.csv"
        feat_df.to_csv(out_path, index=True)

        dropped_for_lags = summary_rows[i]["valid_hourly_rows"] - len(feat_df)
        summary_rows[i]["final_1h_ahead_rows"] = len(feat_df)
        summary_rows[i]["dropped_for_lags_or_target"] = dropped_for_lags
        summary_rows[i]["final_target_start"] = str(feat_df["target_datetime"].min())
        summary_rows[i]["final_target_end"] = str(feat_df["target_datetime"].max())
        summary_rows[i]["num_features"] = len(feature_cols)

        assert feat_df[feature_cols + ["target_next_1h"]].isna().sum().sum() == 0
        print(
            f"  [{name}] Final 1h-ahead rows: {len(feat_df):,} "
            f"(dropped {dropped_for_lags:,} valid hours near split/outage boundaries) | "
            f"Target range: {feat_df['target_datetime'].min()} -> {feat_df['target_datetime'].max()} | "
            f"Saved -> {out_path}"
        )

    print("\n=== STEP E: SECONDARY SAME-HOUR LEAKAGE DEMO DATASETS ===")
    for i, (name, hourly) in enumerate(hourly_splits.items()):
        same_df = build_same_hour_dataset(hourly)
        out_path = PROCESSED_DIR / f"{name}_same_hour.csv"
        same_df.to_csv(out_path, index=True)
        summary_rows[i]["same_hour_rows"] = len(same_df)
        print(f"  [{name}] Same-hour rows: {len(same_df):,} | Saved -> {out_path}")

    print("\n=== STEP F: SAVE SUMMARY TABLE ===")
    summary_df = pd.DataFrame(summary_rows)
    summary_df.to_csv(SUMMARY_CSV, index=False)
    print(summary_df.to_string(index=False))
    print(f"\nSaved summary table -> {SUMMARY_CSV.resolve()}")
    print(f"Total input features for 1h-ahead task: {len(feature_cols)}")
    print("Features:", feature_cols)


if __name__ == "__main__":
    main()
