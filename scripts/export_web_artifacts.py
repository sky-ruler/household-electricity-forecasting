"""
Export the 23-feature 1-hour-ahead HistGradientBoostingRegressor model and backend JSONs
(backend/data/features.json, backend/data/forecast_test.json, backend/models/hgb_model.joblib).
Group G.N-9 — Project 9: Household Electricity Consumption Prediction (UCI ID 235)
"""

from pathlib import Path
import json
import joblib
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor

ROOT = Path(".")
PROC_DIR = ROOT / "data" / "processed"
TAB_DIR = ROOT / "outputs" / "tables"

BACKEND_DATA_DIR = ROOT / "backend" / "data"
MODEL_DIR = ROOT / "backend" / "models"

BACKEND_DATA_DIR.mkdir(parents=True, exist_ok=True)
MODEL_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

FEATURES_23 = [
    "lag_1h", "lag_2h", "lag_3h", "lag_24h", "lag_168h",
    "rolling_mean_3h", "rolling_std_3h", "rolling_mean_24h",
    "Voltage_t", "Global_reactive_power_t",
    "Sub_metering_1_t", "Sub_metering_2_t", "Sub_metering_3_t",
    "hour", "day_of_week", "month", "is_weekend",
    "hour_sin", "hour_cos", "dow_sin", "dow_cos", "month_sin", "month_cos",
]

FEATURE_GROUPS = {
    "lag_1h": ("F1_lags_only", "kW", "Global_active_power 1h before target (at hour t)"),
    "lag_2h": ("F1_lags_only", "kW", "Global_active_power 2h before target (at t-1h)"),
    "lag_3h": ("F1_lags_only", "kW", "Global_active_power 3h before target (at t-2h)"),
    "lag_24h": ("F1_lags_only", "kW", "Global_active_power 24h before target (same hour yesterday)"),
    "lag_168h": ("F1_lags_only", "kW", "Global_active_power 168h before target (same hour last week)"),
    "rolling_mean_3h": ("F2_lags_rolling", "kW", "3-hour rolling mean ending at hour t"),
    "rolling_std_3h": ("F2_lags_rolling", "kW", "3-hour rolling std ending at hour t"),
    "rolling_mean_24h": ("F2_lags_rolling", "kW", "24-hour rolling mean ending at hour t"),
    "hour": ("F3_lags_rolling_calendar", "0-23", "Target hour of day (t+1h)"),
    "day_of_week": ("F3_lags_rolling_calendar", "0-6", "Target day of week (Mon=0..Sun=6)"),
    "month": ("F3_lags_rolling_calendar", "1-12", "Target month of year (1..12)"),
    "is_weekend": ("F3_lags_rolling_calendar", "0/1", "1 if target timestamp is Sat/Sun else 0"),
    "hour_sin": ("F3_lags_rolling_calendar", "[-1,1]", "Sine encoding of target hour (24h cycle)"),
    "hour_cos": ("F3_lags_rolling_calendar", "[-1,1]", "Cosine encoding of target hour (24h cycle)"),
    "dow_sin": ("F3_lags_rolling_calendar", "[-1,1]", "Sine encoding of target day_of_week (7d cycle)"),
    "dow_cos": ("F3_lags_rolling_calendar", "[-1,1]", "Cosine encoding of target day_of_week (7d cycle)"),
    "month_sin": ("F3_lags_rolling_calendar", "[-1,1]", "Sine encoding of target month (12m cycle)"),
    "month_cos": ("F3_lags_rolling_calendar", "[-1,1]", "Cosine encoding of target month (12m cycle)"),
    "Voltage_t": ("F4_all_23_features", "V", "Hourly mean Voltage at hour t"),
    "Global_reactive_power_t": ("F4_all_23_features", "kW", "Hourly mean Global_reactive_power at hour t"),
    "Sub_metering_1_t": ("F4_all_23_features", "Wh", "Hourly sum Sub_metering_1 (kitchen) at hour t"),
    "Sub_metering_2_t": ("F4_all_23_features", "Wh", "Hourly sum Sub_metering_2 (laundry) at hour t"),
    "Sub_metering_3_t": ("F4_all_23_features", "Wh", "Hourly sum Sub_metering_3 (water heater/AC) at hour t"),
}


def write_json(name: str, obj: object) -> None:
    p = BACKEND_DATA_DIR / name
    p.write_text(json.dumps(obj, indent=2), encoding="utf-8")


def main() -> None:
    print("=== 1. READING EXISTING TABLES & PROCESSED DATA ===")
    eda_df = pd.read_csv(TAB_DIR / "03_train_eda_summary.csv")
    train_1h = pd.read_csv(PROC_DIR / "train_1h.csv")
    val_1h = pd.read_csv(PROC_DIR / "val_1h.csv")
    test_1h = pd.read_csv(PROC_DIR / "test_1h.csv")

    eda_map = eda_df.set_index("feature").to_dict(orient="index")
    features_out = []
    for fname in FEATURES_23:
        grp, unit, desc = FEATURE_GROUPS[fname]
        st = eda_map[fname]
        features_out.append({
            "name": fname,
            "group": grp,
            "unit": unit,
            "description": desc,
            "train_mean": float(st["mean"]),
            "train_median": float(st["median"]),
            "train_std": float(st["std"]),
            "train_min": float(st["min"]),
            "train_max": float(st["max"]),
            "corr_with_target": float(st["corr_with_target_next_1h"]),
        })
    write_json("features.json", features_out)

    print("=== 2. FITTING LOCKED HGB MODEL + EXPORTING TEST FORECASTS ===")
    tv_1h = pd.concat([train_1h, val_1h], ignore_index=True)
    X_tv = tv_1h[FEATURES_23].to_numpy()
    y_tv = tv_1h["target_next_1h"].to_numpy()
    X_te = test_1h[FEATURES_23].to_numpy()
    y_te = test_1h["target_next_1h"].to_numpy()

    hgb = HistGradientBoostingRegressor(max_iter=200, max_depth=6, learning_rate=0.05, random_state=RANDOM_STATE)
    hgb.fit(X_tv, y_tv)
    hgb_pred = hgb.predict(X_te)

    rf = RandomForestRegressor(n_estimators=100, max_depth=18, min_samples_leaf=10, n_jobs=-1, random_state=RANDOM_STATE)
    rf.fit(X_tv, y_tv)
    rf_pred = rf.predict(X_te)

    model_path = MODEL_DIR / "hgb_model.joblib"
    joblib.dump({"model": hgb, "features": FEATURES_23, "random_state": RANDOM_STATE}, model_path)
    print(f"Saved HGB model -> {model_path.resolve()} ({model_path.stat().st_size:,} bytes)")

    forecast_records = []
    for i in range(len(test_1h)):
        row = test_1h.iloc[i]
        feat_dict = {f: round(float(row[f]), 5) for f in FEATURES_23}
        forecast_records.append({
            "target_datetime": str(row["target_datetime"]),
            "actual": round(float(y_te[i]), 5),
            "hgb_pred": round(float(hgb_pred[i]), 5),
            "rf_pred": round(float(rf_pred[i]), 5),
            "features": feat_dict,
        })
    write_json("forecast_test.json", forecast_records)
    print(f"Exported features.json & forecast_test.json to {BACKEND_DATA_DIR.resolve()}")


if __name__ == "__main__":
    main()
