"""
Train the locked 17-feature Same-Hour (WITHOUT Global_intensity) HistGradientBoostingRegressor
on train+val, evaluate ONCE on held-out test_same_hour.csv, and export model + JSON artifacts.
Group G.N-9 — Project 9 (UCI ID 235)
"""

from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

ROOT = Path(".")
PROC_DIR = ROOT / "data" / "processed"
MODEL_DIR = ROOT / "backend" / "models"
BACKEND_DATA_DIR = ROOT / "backend" / "data"
WEB_DATA_DIR = ROOT / "web" / "public" / "data"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
BACKEND_DATA_DIR.mkdir(parents=True, exist_ok=True)
WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)

FEATURES_17 = [
    "Voltage",
    "Global_reactive_power",
    "Sub_metering_1",
    "Sub_metering_2",
    "Sub_metering_3",
    "hour",
    "is_weekend",
    "dow",
    "month",
    "hour_sin",
    "hour_cos",
    "dow_sin",
    "dow_cos",
    "month_sin",
    "month_cos",
    "sub_sum",
    "volt_reac",
]


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    d = df.copy()
    dt = pd.to_datetime(d["datetime"])
    d["dow"] = dt.dt.day_of_week
    d["month"] = dt.dt.month
    d["hour_sin"] = np.sin(2.0 * np.pi * d["hour"] / 24.0)
    d["hour_cos"] = np.cos(2.0 * np.pi * d["hour"] / 24.0)
    d["dow_sin"] = np.sin(2.0 * np.pi * d["dow"] / 7.0)
    d["dow_cos"] = np.cos(2.0 * np.pi * d["dow"] / 7.0)
    d["month_sin"] = np.sin(2.0 * np.pi * d["month"] / 12.0)
    d["month_cos"] = np.cos(2.0 * np.pi * d["month"] / 12.0)
    d["sub_sum"] = d["Sub_metering_1"] + d["Sub_metering_2"] + d["Sub_metering_3"]
    d["volt_reac"] = d["Voltage"] * d["Global_reactive_power"]
    return d


def main() -> None:
    tr = build_features(pd.read_csv(PROC_DIR / "train_same_hour.csv"))
    va = build_features(pd.read_csv(PROC_DIR / "val_same_hour.csv"))
    te = build_features(pd.read_csv(PROC_DIR / "test_same_hour.csv"))

    tr_va = pd.concat([tr, va], ignore_index=True)

    model = HistGradientBoostingRegressor(
        learning_rate=0.05,
        max_iter=400,
        max_leaf_nodes=63,
        min_samples_leaf=30,
        random_state=42,
    )
    model.fit(tr_va[FEATURES_17], tr_va["Global_active_power"].values)

    y_test = te["Global_active_power"].values
    y_pred = model.predict(te[FEATURES_17])

    n = len(y_test)
    p = len(FEATURES_17)
    mae = float(mean_absolute_error(y_test, y_pred))
    mse = float(mean_squared_error(y_test, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_test, y_pred))
    adj_r2 = float(1.0 - (1.0 - r2) * (n - 1) / (n - p - 1))

    print(f"SAME-HOUR TEST (n={n}, p={p}): R2={r2:.6f}, Adj_R2={adj_r2:.6f}, RMSE={rmse:.6f}, MAE={mae:.6f}")

    joblib.dump({"model": model, "features": FEATURES_17}, MODEL_DIR / "hgb_same_hour_model.joblib")

    # Export last 120 test samples for interactive web & API demo
    tail = te.tail(120).copy()
    tail_preds = y_pred[-120:]
    samples = []
    for (_, row), pred in zip(tail.iterrows(), tail_preds):
        samples.append(
            {
                "datetime": str(row["datetime"]),
                "actual": round(float(row["Global_active_power"]), 4),
                "pred": round(float(pred), 4),
                "features": {col: round(float(row[col]), 6) for col in FEATURES_17},
            }
        )

    summary = {
        "model": "HistGradientBoostingRegressor (Same-Hour, No Global_intensity)",
        "train_val_rows": int(len(tr_va)),
        "test_rows": int(n),
        "n_features": int(p),
        "features": FEATURES_17,
        "MAE": round(mae, 6),
        "MSE": round(mse, 6),
        "RMSE": round(rmse, 6),
        "R2": round(r2, 6),
        "Adjusted_R2": round(adj_r2, 6),
        "samples": samples,
    }

    (WEB_DATA_DIR / "same_hour_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    (BACKEND_DATA_DIR / "same_hour_samples.json").write_text(json.dumps(samples, indent=2), encoding="utf-8")
    print("Exported hgb_same_hour_model.joblib, same_hour_summary.json, and same_hour_samples.json")


if __name__ == "__main__":
    main()
