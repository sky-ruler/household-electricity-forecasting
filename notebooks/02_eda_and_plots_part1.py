"""
Stage 5: Training-Set-Only EDA & First Two Required Visualisations
Group G.N-9 — Project 9: Household Electricity Consumption Prediction (UCI ID 235)
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

TRAIN_PATH = Path("data/processed/train_1h.csv")
OUT_CSV = Path("outputs/tables/03_train_eda_summary.csv")
FIG_DIR = Path("outputs/figures")

OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
FIG_DIR.mkdir(parents=True, exist_ok=True)


def main() -> None:
    print("=== 1. LOAD TRAINING SPLIT ONLY (NO VAL/TEST PEEKING) ===")
    df = pd.read_csv(TRAIN_PATH, parse_dates=["target_datetime"])
    df = df.sort_values("target_datetime").reset_index(drop=True)
    print(f"Loaded {len(df):,} training rows | Range: {df['target_datetime'].min()} -> {df['target_datetime'].max()}")

    print("\n=== 2. TARGET & FEATURE SUMMARY STATISTICS ===")
    target = df["target_next_1h"]
    q25 = float(target.quantile(0.25))
    q75 = float(target.quantile(0.75))
    iqr = q75 - q25
    print(
        f"target_next_1h (kW): mean={target.mean():.4f}, median={target.median():.4f}, "
        f"std={target.std():.4f}, IQR={iqr:.4f} (Q25={q25:.4f}, Q75={q75:.4f}), "
        f"min={target.min():.4f}, max={target.max():.4f}"
    )

    # Top 5 peak hours in training set
    top_spikes = df.nlargest(5, "target_next_1h")[["target_datetime", "target_next_1h"]]
    print("\nTop 5 highest hourly consumption spikes in training set:")
    for _, r in top_spikes.iterrows():
        print(f"  {r['target_datetime']}: {r['target_next_1h']:.4f} kW")

    print("\n=== 3. HOURLY, WEEKDAY/WEEKEND & MONTHLY PROFILES ===")
    hourly_prof = df.groupby("hour")["target_next_1h"].agg(["mean", "median", "std", "count"])
    peak_hour = int(hourly_prof["mean"].idxmax())
    low_hour = int(hourly_prof["mean"].idxmin())
    print(f"Peak hour (highest mean): {peak_hour:02d}:00 -> {hourly_prof.loc[peak_hour, 'mean']:.4f} kW")
    print(f"Lowest hour (lowest mean): {low_hour:02d}:00 -> {hourly_prof.loc[low_hour, 'mean']:.4f} kW")
    print("Top 5 peak hours of day:")
    for h, row in hourly_prof.sort_values("mean", ascending=False).head(5).iterrows():
        print(f"  Hour {h:02d}:00 -> mean={row['mean']:.4f} kW, median={row['median']:.4f} kW")

    wk_prof = df.groupby("is_weekend")["target_next_1h"].agg(["mean", "median", "count"])
    print(f"\nWeekday (is_weekend=0): mean={wk_prof.loc[0, 'mean']:.4f} kW, median={wk_prof.loc[0, 'median']:.4f} kW (n={int(wk_prof.loc[0, 'count']):,})")
    print(f"Weekend (is_weekend=1): mean={wk_prof.loc[1, 'mean']:.4f} kW, median={wk_prof.loc[1, 'median']:.4f} kW (n={int(wk_prof.loc[1, 'count']):,})")

    monthly_prof = df.groupby("month")["target_next_1h"].agg(["mean", "median", "std", "count"])
    peak_month = int(monthly_prof["mean"].idxmax())
    low_month = int(monthly_prof["mean"].idxmin())
    print(f"\nPeak month (highest mean): Month {peak_month} -> {monthly_prof.loc[peak_month, 'mean']:.4f} kW")
    print(f"Lowest month (lowest mean): Month {low_month} -> {monthly_prof.loc[low_month, 'mean']:.4f} kW")
    for m, row in monthly_prof.iterrows():
        print(f"  Month {m:02d}: mean={row['mean']:.4f} kW, median={row['median']:.4f} kW (n={int(row['count']):,})")

    print("\n=== 4. CORRELATIONS WITH target_next_1h ===")
    numeric_cols = [c for c in df.columns if c not in ("datetime", "target_datetime")]
    corrs = df[numeric_cols].corr(method="pearson")["target_next_1h"].drop("target_next_1h").sort_values(ascending=False)
    print("Top 10 positively/negatively correlated features (by absolute Pearson r):")
    top_abs = corrs.reindex(corrs.abs().sort_values(ascending=False).index)
    for feat, val in top_abs.head(10).items():
        print(f"  {feat:24s}: r = {val:+.4f}")

    # Save comprehensive EDA summary CSV
    summary_rows = []
    for col in numeric_cols:
        s = df[col]
        q1 = float(s.quantile(0.25))
        q3 = float(s.quantile(0.75))
        summary_rows.append({
            "feature": col,
            "count": int(s.count()),
            "mean": round(float(s.mean()), 6),
            "median": round(float(s.median()), 6),
            "std": round(float(s.std()), 6),
            "iqr": round(q3 - q1, 6),
            "min": round(float(s.min()), 6),
            "max": round(float(s.max()), 6),
            "corr_with_target_next_1h": round(float(corrs[col]), 6) if col != "target_next_1h" else 1.0,
        })
    pd.DataFrame(summary_rows).to_csv(OUT_CSV, index=False)
    print(f"\nSaved EDA summary table -> {OUT_CSV.resolve()}")

    print("\n=== 5. GENERATING REQUIRED PLOTS (1 & 2) ===")
    plt.rcParams.update({
        "figure.dpi": 150,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.alpha": 0.25,
    })

    # Plot 1: Consumption over time (Training Split)
    fig, ax = plt.subplots(figsize=(12, 5))
    ax.plot(
        df["target_datetime"],
        df["target_next_1h"],
        color="#4c78a8",
        alpha=0.35,
        linewidth=0.6,
        label="Hourly Consumption (kW)",
    )
    # 7-day (168h) rolling average computed on time-indexed series for readability
    ts = df.set_index("target_datetime")["target_next_1h"].resample("1h").mean()
    rolling_7d = ts.rolling("7D", min_periods=24).mean()
    ax.plot(
        rolling_7d.index,
        rolling_7d.values,
        color="#e45756",
        linewidth=1.6,
        label="7-Day Rolling Average (kW)",
    )
    ax.set_title("Household Electricity Consumption Over Time (Training Split: Dec 2006 – Sep 2009)", fontsize=13, fontweight="bold", pad=10)
    ax.set_xlabel("Date", fontsize=11)
    ax.set_ylabel("Active Power (kW)", fontsize=11)
    ax.xaxis.set_major_locator(mdates.MonthLocator(interval=3))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%b %Y"))
    plt.xticks(rotation=30, ha="right")
    ax.legend(loc="upper right", frameon=True)
    fig.text(
        0.5, 0.01,
        "Caption: Hourly active power fluctuates around a ~1.10 kW average with clear winter peaks and summer dips across 2006–2009.",
        ha="center", fontsize=9, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.04, 1, 1])
    p1 = FIG_DIR / "01_consumption_over_time.png"
    fig.savefig(p1, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 1 -> {p1.resolve()}")

    # Plot 2: Hourly & Monthly Consumption Profile
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))

    # Left panel: Hourly profile (0..23)
    axes[0].plot(hourly_prof.index, hourly_prof["mean"], marker="o", color="#4c78a8", linewidth=2, label="Mean (kW)")
    axes[0].plot(hourly_prof.index, hourly_prof["median"], marker="s", linestyle="--", color="#72b7b2", linewidth=1.5, label="Median (kW)")
    axes[0].set_title("Average Consumption by Hour of Day", fontsize=12, fontweight="bold")
    axes[0].set_xlabel("Hour of Day (0 = Midnight, 23 = 11 PM)", fontsize=10)
    axes[0].set_ylabel("Active Power (kW)", fontsize=10)
    axes[0].set_xticks(range(0, 24, 2))
    axes[0].legend(frameon=True)

    # Right panel: Monthly profile (1..12)
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    axes[1].bar(monthly_prof.index, monthly_prof["mean"], color="#f58518", alpha=0.85, edgecolor="#333333", linewidth=0.5)
    axes[1].set_title("Average Consumption by Month of Year", fontsize=12, fontweight="bold")
    axes[1].set_xlabel("Month", fontsize=10)
    axes[1].set_ylabel("Mean Active Power (kW)", fontsize=10)
    axes[1].set_xticks(range(1, 13))
    axes[1].set_xticklabels(month_names)

    fig.suptitle("Daily & Seasonal Electricity Consumption Profiles (Training Split)", fontsize=13, fontweight="bold", y=0.98)
    fig.text(
        0.5, 0.01,
        "Caption: Household demand dips overnight, rises in the morning, peaks in the evening (~20:00–21:00), and is highest in winter (Dec–Feb).",
        ha="center", fontsize=9, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.04, 1, 0.94])
    p2 = FIG_DIR / "02_hourly_monthly_profile.png"
    fig.savefig(p2, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 2 -> {p2.resolve()}")


if __name__ == "__main__":
    main()
