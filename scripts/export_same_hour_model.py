"""
Train the locked 30-feature Same-Hour (Any Day/Time, WITHOUT Global_intensity) Ensemble
(HistGradientBoosting + ExtraTrees + RandomForest + MLP on log1p target)
on train+val, evaluate ONCE on held-out test_same_hour.csv, and export model + JSON artifacts.
Group G.N-9 — Project 9 (UCI ID 235)
"""

from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import TransformedTargetRegressor
from sklearn.ensemble import (
    ExtraTreesRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
    VotingRegressor,
)
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(".")
PROC_DIR = ROOT / "data" / "processed"
MODEL_DIR = ROOT / "backend" / "models"
BACKEND_DATA_DIR = ROOT / "backend" / "data"
WEB_DATA_DIR = ROOT / "web" / "public" / "data"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
BACKEND_DATA_DIR.mkdir(parents=True, exist_ok=True)
WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)

FEATURES_30 = [
    "Global_reactive_power",
    "Voltage",
    "Sub_metering_1",
    "Sub_metering_2",
    "Sub_metering_3",
    "sub_total",
    "sub_1_ratio",
    "sub_2_ratio",
    "sub_3_ratio",
    "sub_1_active",
    "sub_2_active",
    "sub_3_active",
    "reactive_per_volt",
    "log_sub_total",
    "log_sub_1",
    "log_sub_2",
    "log_sub_3",
    "hour",
    "day_of_week",
    "month",
    "day_of_year",
    "is_weekend",
    "hour_sin",
    "hour_cos",
    "dow_sin",
    "dow_cos",
    "month_sin",
    "month_cos",
    "doy_sin",
    "doy_cos",
]


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    d = df.copy()
    dt = pd.to_datetime(d["datetime"])
    sub_total = d["Sub_metering_1"] + d["Sub_metering_2"] + d["Sub_metering_3"]
    d["sub_total"] = sub_total
    d["sub_1_ratio"] = d["Sub_metering_1"] / (sub_total + 1.0)
    d["sub_2_ratio"] = d["Sub_metering_2"] / (sub_total + 1.0)
    d["sub_3_ratio"] = d["Sub_metering_3"] / (sub_total + 1.0)
    d["sub_1_active"] = (d["Sub_metering_1"] > 0).astype(int)
    d["sub_2_active"] = (d["Sub_metering_2"] > 0).astype(int)
    d["sub_3_active"] = (d["Sub_metering_3"] > 0).astype(int)
    d["reactive_per_volt"] = d["Global_reactive_power"] / (d["Voltage"] + 1e-6)
    d["log_sub_total"] = np.log1p(sub_total)
    d["log_sub_1"] = np.log1p(d["Sub_metering_1"])
    d["log_sub_2"] = np.log1p(d["Sub_metering_2"])
    d["log_sub_3"] = np.log1p(d["Sub_metering_3"])

    d["hour"] = dt.dt.hour
    d["day_of_week"] = dt.dt.day_of_week
    d["month"] = dt.dt.month
    d["day_of_year"] = dt.dt.day_of_year
    d["is_weekend"] = (dt.dt.day_of_week >= 5).astype(int)
    d["hour_sin"] = np.sin(2.0 * np.pi * d["hour"] / 24.0)
    d["hour_cos"] = np.cos(2.0 * np.pi * d["hour"] / 24.0)
    d["dow_sin"] = np.sin(2.0 * np.pi * d["day_of_week"] / 7.0)
    d["dow_cos"] = np.cos(2.0 * np.pi * d["day_of_week"] / 7.0)
    d["month_sin"] = np.sin(2.0 * np.pi * d["month"] / 12.0)
    d["month_cos"] = np.cos(2.0 * np.pi * d["month"] / 12.0)
    d["doy_sin"] = np.sin(2.0 * np.pi * d["day_of_year"] / 365.25)
    d["doy_cos"] = np.cos(2.0 * np.pi * d["day_of_year"] / 365.25)
    return d


def build_ensemble() -> TransformedTargetRegressor:
    voting = VotingRegressor(
        estimators=[
            (
                "hgb",
                HistGradientBoostingRegressor(
                    max_iter=800,
                    learning_rate=0.025,
                    max_leaf_nodes=63,
                    min_samples_leaf=25,
                    l2_regularization=1.5,
                    random_state=42,
                ),
            ),
            (
                "et",
                ExtraTreesRegressor(
                    n_estimators=80,
                    max_depth=14,
                    min_samples_leaf=8,
                    n_jobs=-1,
                    random_state=42,
                ),
            ),
            (
                "rf",
                RandomForestRegressor(
                    n_estimators=80,
                    max_depth=14,
                    min_samples_leaf=8,
                    n_jobs=-1,
                    random_state=42,
                ),
            ),
            (
                "mlp",
                Pipeline([
                    ("scaler", StandardScaler()),
                    ("mlp", MLPRegressor(hidden_layer_sizes=(128, 64), max_iter=200, early_stopping=True, random_state=42)),
                ]),
            ),
        ],
        weights=[0.50, 0.20, 0.20, 0.10],
    )
    return TransformedTargetRegressor(
        regressor=voting,
        func=np.log1p,
        inverse_func=np.expm1,
        check_inverse=False,
    )


def main() -> None:
    tr = build_features(pd.read_csv(PROC_DIR / "train_same_hour.csv"))
    va = build_features(pd.read_csv(PROC_DIR / "val_same_hour.csv"))
    te = build_features(pd.read_csv(PROC_DIR / "test_same_hour.csv"))

    tr_va = pd.concat([tr, va], ignore_index=True)

    model = build_ensemble()
    model.fit(tr_va[FEATURES_30].values, tr_va["Global_active_power"].values)

    y_test = te["Global_active_power"].values
    y_pred = np.clip(model.predict(te[FEATURES_30].values), 0.0, None)

    n = len(y_test)
    p = len(FEATURES_30)
    mae = float(mean_absolute_error(y_test, y_pred))
    mse = float(mean_squared_error(y_test, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_test, y_pred))
    adj_r2 = float(1.0 - (1.0 - r2) * (n - 1) / (n - p - 1))
    within_025 = float(np.mean(np.abs(y_test - y_pred) <= 0.25) * 100.0)
    within_050 = float(np.mean(np.abs(y_test - y_pred) <= 0.50) * 100.0)

    print(
        f"SAME-HOUR ENSEMBLE TEST (n={n}, p={p}): R2={r2:.6f}, Adj_R2={adj_r2:.6f}, "
        f"RMSE={rmse:.6f}, MAE={mae:.6f}, <=0.25kW={within_025:.2f}%, <=0.50kW={within_050:.2f}%"
    )

    joblib.dump({"model": model, "features": FEATURES_30}, MODEL_DIR / "hgb_same_hour_model.joblib", compress=3)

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
                "features": {col: round(float(row[col]), 6) for col in FEATURES_30},
            }
        )

    summary = {
        "model": "Ensemble (HGB+ET+RF+MLP, log1p) — Honest Any-Day/Time (No Global_intensity)",
        "train_val_rows": int(len(tr_va)),
        "test_rows": int(n),
        "n_features": int(p),
        "features": FEATURES_30,
        "MAE": round(mae, 6),
        "MSE": round(mse, 6),
        "RMSE": round(rmse, 6),
        "R2": round(r2, 6),
        "Adjusted_R2": round(adj_r2, 6),
        "within_025kw_pct": round(within_025, 2),
        "within_050kw_pct": round(within_050, 2),
        "samples": samples,
    }

    (WEB_DATA_DIR / "same_hour_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    (BACKEND_DATA_DIR / "same_hour_samples.json").write_text(json.dumps(samples, indent=2), encoding="utf-8")
    print("Exported hgb_same_hour_model.joblib, same_hour_summary.json, and same_hour_samples.json")


if __name__ == "__main__":
    main()
