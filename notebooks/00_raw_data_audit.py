"""
Stage 3: Read-only Raw Dataset Audit for UCI Household Electric Power Consumption (ID 235)
Group G.N-9 — Project 9: Household Electricity Consumption Prediction
"""

from pathlib import Path
import pandas as pd
import numpy as np

RAW_PATH = Path("household_power_consumption.txt")
OUT_CSV = Path("outputs/tables/01_raw_data_audit.csv")
OUT_CSV.parent.mkdir(parents=True, exist_ok=True)

NUMERIC_COLS = [
    "Global_active_power",
    "Global_reactive_power",
    "Voltage",
    "Global_intensity",
    "Sub_metering_1",
    "Sub_metering_2",
    "Sub_metering_3",
]


def main() -> None:
    if not RAW_PATH.exists():
        raise FileNotFoundError(f"Raw dataset not found at {RAW_PATH.resolve()}")

    print("=== 1. FILE & RAW LOAD ===")
    print(f"File: {RAW_PATH.resolve()} ({RAW_PATH.stat().st_size:,} bytes)")

    # Read with na_values=['?'] so '?' becomes NaN cleanly without modifying raw file
    df = pd.read_csv(
        RAW_PATH,
        sep=";",
        na_values=["?"],
        low_memory=False,
    )

    n_rows, n_cols = df.shape
    mem_bytes = df.memory_usage(deep=True).sum()
    print(f"Rows: {n_rows:,} | Columns: {n_cols}")
    print(f"Column names: {list(df.columns)}")
    print(f"RAM memory footprint (deep=True): {mem_bytes / (1024 ** 2):.2f} MB ({mem_bytes:,} bytes)")
    print("\nRaw dtypes after na_values=['?']:")
    print(df.dtypes.to_string())

    print("\n=== 2. TIMESTAMP & CHRONOLOGICAL CHECK ===")
    dt = pd.to_datetime(df["Date"] + " " + df["Time"], format="%d/%m/%Y %H:%M:%S")
    print(f"First timestamp: {dt.iloc[0]} (raw: {df['Date'].iloc[0]} {df['Time'].iloc[0]})")
    print(f"Last timestamp:  {dt.iloc[-1]} (raw: {df['Date'].iloc[-1]} {df['Time'].iloc[-1]})")
    print(f"Strictly monotonic increasing: {dt.is_monotonic_increasing and dt.is_unique}")
    print(f"Monotonic increasing (non-decreasing): {dt.is_monotonic_increasing}")
    print(f"Duplicate timestamps: {dt.duplicated().sum():,}")

    diffs = dt.diff().dropna()
    non_60s = diffs[diffs != pd.Timedelta(minutes=1)]
    print(f"Total minute-to-minute transitions: {len(diffs):,}")
    print(f"Non-1-minute transitions (gaps or anomalies): {len(non_60s):,}")
    if len(non_60s) > 0:
        print("Sample non-1-minute transitions:")
        for idx, delta in non_60s.head(10).items():
            print(f"  Row {idx}: {dt.iloc[idx - 1]} -> {dt.iloc[idx]} (delta={delta})")

    # Expected total minutes in range
    expected_minutes = int((dt.iloc[-1] - dt.iloc[0]).total_seconds() // 60) + 1
    print(f"Expected 1-minute rows from start to end: {expected_minutes:,} (actual: {n_rows:,}, diff: {expected_minutes - n_rows:,})")

    print("\n=== 3. DUPLICATE ROW CHECK ===")
    exact_dups = df.duplicated().sum()
    print(f"Exact duplicate rows: {exact_dups:,}")

    print("\n=== 4. MISSING VALUES ('?') BREAKDOWN ===")
    missing_counts = df.isna().sum()
    missing_pct = (missing_counts / n_rows) * 100
    for col in df.columns:
        print(f"  {col:24s}: {missing_counts[col]:>8,} ({missing_pct[col]:.4f}%)")

    # Rows where any numeric column is missing
    any_missing_mask = df[NUMERIC_COLS].isna().any(axis=1)
    all_missing_mask = df[NUMERIC_COLS].isna().all(axis=1)
    print(f"Rows with ANY numeric missing: {any_missing_mask.sum():,} ({any_missing_mask.mean() * 100:.4f}%)")
    print(f"Rows with ALL numeric missing: {all_missing_mask.sum():,} ({all_missing_mask.mean() * 100:.4f}%)")

    # Missing by Year-Month
    missing_dt = dt[any_missing_mask]
    ym_counts = missing_dt.dt.to_period("M").value_counts().sort_index()
    print("\nMissing rows by Year-Month (all months with >0 missing):")
    for ym, cnt in ym_counts.items():
        print(f"  {ym}: {cnt:,} missing minutes")

    # Top 10 dates with most missing rows
    date_counts = missing_dt.dt.date.value_counts().head(10)
    print("\nTop 10 dates with most missing minutes:")
    for d_val, cnt in date_counts.items():
        print(f"  {d_val}: {cnt:,} / 1440 minutes")

    # Contiguous missing blocks (>= 60 minutes)
    block_id = (any_missing_mask != any_missing_mask.shift()).cumsum()
    missing_blocks = (
        pd.DataFrame({"dt": dt, "is_miss": any_missing_mask, "block": block_id})
        .query("is_miss")
        .groupby("block")
        .agg(start=("dt", "min"), end=("dt", "max"), minutes=("dt", "count"))
        .sort_values("minutes", ascending=False)
    )
    print(f"\nTotal contiguous missing blocks: {len(missing_blocks):,}")
    print("Top 10 longest contiguous missing blocks:")
    for _, row in missing_blocks.head(10).iterrows():
        print(f"  {row['start']} to {row['end']} ({row['minutes']:,} mins / {row['minutes']/60:.1f} hrs)")

    print("\n=== 5. SUMMARY STATISTICS & CORRELATION WITH TARGET ===")
    stats_rows = []
    corr_series = df[NUMERIC_COLS].corr(method="pearson")["Global_active_power"]

    for col in NUMERIC_COLS:
        s = df[col]
        row_info = {
            "column": col,
            "dtype": str(s.dtype),
            "non_null_count": int(s.notna().sum()),
            "missing_count": int(s.isna().sum()),
            "missing_pct": round(float(s.isna().mean() * 100), 4),
            "min": round(float(s.min()), 6),
            "median": round(float(s.median()), 6),
            "mean": round(float(s.mean()), 6),
            "max": round(float(s.max()), 6),
            "std": round(float(s.std()), 6),
            "negative_count": int((s < 0).sum()),
            "pearson_corr_with_Global_active_power": round(float(corr_series[col]), 6),
        }
        stats_rows.append(row_info)

    audit_df = pd.DataFrame(stats_rows)
    audit_df.to_csv(OUT_CSV, index=False)
    print(audit_df.to_string(index=False))
    print(f"\nSaved audit summary table to: {OUT_CSV.resolve()}")


if __name__ == "__main__":
    main()
