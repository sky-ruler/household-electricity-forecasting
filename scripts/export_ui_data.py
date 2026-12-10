"""
Export real project tables, training 24h profile (for the 3D Hero), and 6 PNG figures
into web/public/data/ and web/public/figures/ with zero hardcoded numbers.
Group G.N-9 — Project 9 (UCI ID 235)
"""

from pathlib import Path
import json
import shutil
import pandas as pd

ROOT = Path(".")
TAB_DIR = ROOT / "outputs" / "tables"
FIG_DIR = ROOT / "outputs" / "figures"
PROC_DIR = ROOT / "data" / "processed"
BACKEND_DATA = ROOT / "backend" / "data"

WEB_DATA = ROOT / "web" / "public" / "data"
WEB_FIGS = ROOT / "web" / "public" / "figures"

WEB_DATA.mkdir(parents=True, exist_ok=True)
WEB_FIGS.mkdir(parents=True, exist_ok=True)


def csv_to_json(csv_name: str, json_name: str) -> None:
    df = pd.read_csv(TAB_DIR / csv_name)
    records = df.where(pd.notna(df), None).to_dict(orient="records")
    (WEB_DATA / json_name).write_text(json.dumps(records, indent=2), encoding="utf-8")


def main() -> None:
    csv_to_json("01_raw_data_audit.csv", "raw_audit.json")
    csv_to_json("02_split_and_feature_summary.csv", "splits.json")
    csv_to_json("04_val_benchmark_results.csv", "val_benchmark.json")
    csv_to_json("05_final_test_metrics.csv", "test_metrics.json")
    csv_to_json("06_leakage_comparison.csv", "leakage.json")

    shutil.copy2(BACKEND_DATA / "same_hour_summary.json", WEB_DATA / "same_hour_summary.json")

    # Real 24-hour profile from training split only (for 3D Hero slider)
    tr = pd.read_csv(PROC_DIR / "train_same_hour.csv")
    prof = (
        tr.groupby("hour")[
            ["Global_active_power", "Voltage", "Global_reactive_power", "Sub_metering_1", "Sub_metering_2", "Sub_metering_3"]
        ]
        .mean()
        .reset_index()
        .round(4)
    )
    (WEB_DATA / "hourly_profile_24h.json").write_text(
        json.dumps(prof.to_dict(orient="records"), indent=2), encoding="utf-8"
    )

    # Copy all 6 required plots
    for png in sorted(FIG_DIR.glob("*.png")):
        shutil.copy2(png, WEB_FIGS / png.name)

    print("Exported all JSON datasets and 6 PNG figures to web/public/.")


if __name__ == "__main__":
    main()
