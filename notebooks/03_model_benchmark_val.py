"""
Stage 6: Systematic Model & Feature-Group Benchmark on Train / Validation Splits
Group G.N-9 — Project 9: Household Electricity Consumption Prediction (UCI ID 235)
Strict discipline: Fit scalers & models ONLY on train_1h.csv; evaluate ONLY on val_1h.csv.
test_1h.csv is NOT touched in this script.
"""

from pathlib import Path
import time
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

TRAIN_PATH = Path("data/processed/train_1h.csv")
VAL_PATH = Path("data/processed/val_1h.csv")
OUT_CSV = Path("outputs/tables/04_val_benchmark_results.csv")
OUT_CSV.parent.mkdir(parents=True, exist_ok=True)

F1_LAGS = ["lag_1h", "lag_2h", "lag_3h", "lag_24h", "lag_168h"]
F2_ROLLING = F1_LAGS + ["rolling_mean_3h", "rolling_std_3h", "rolling_mean_24h"]
F3_CALENDAR = F2_ROLLING + [
    "hour", "day_of_week", "month", "is_weekend",
    "hour_sin", "hour_cos", "dow_sin", "dow_cos", "month_sin", "month_cos",
]
F4_ALL = F3_CALENDAR + [
    "Voltage_t", "Global_reactive_power_t",
    "Sub_metering_1_t", "Sub_metering_2_t", "Sub_metering_3_t",
]

FEATURE_GROUPS = {
    "F1_lags_only": F1_LAGS,
    "F2_lags_rolling": F2_ROLLING,
    "F3_lags_rolling_calendar": F3_CALENDAR,
    "F4_all_23_features": F4_ALL,
}


def adjusted_r2(r2: float, n: int, p: int) -> float:
    return 1.0 - (1.0 - r2) * (n - 1) / (n - p - 1)


def eval_regression(y_true: np.ndarray, y_pred: np.ndarray, p: int) -> dict:
    n = len(y_true)
    mae = float(mean_absolute_error(y_true, y_pred))
    mse = float(mean_squared_error(y_true, y_pred))
    rmse = float(np.sqrt(mse))
    r2 = float(r2_score(y_true, y_pred))
    adj_r2 = float(adjusted_r2(r2, n, p))
    return {
        "MAE": round(mae, 6),
        "MSE": round(mse, 6),
        "RMSE": round(rmse, 6),
        "R2": round(r2, 6),
        "Adjusted_R2": round(adj_r2, 6),
    }


def main() -> None:
    t0_all = time.perf_counter()
    print("=== 1. LOAD TRAIN & VALIDATION SPLITS (TEST SPLIT UNTOUCHED) ===")
    train_df = pd.read_csv(TRAIN_PATH)
    val_df = pd.read_csv(VAL_PATH)
    y_train = train_df["target_next_1h"].to_numpy()
    y_val = val_df["target_next_1h"].to_numpy()
    print(f"Train rows: {len(train_df):,} | Val rows: {len(val_df):,}")

    # Build model candidate list
    candidates = []
    candidates.append(("LinearRegression", "scaled=True", lambda: Pipeline([
        ("scaler", StandardScaler()),
        ("model", LinearRegression()),
    ])))
    for alpha in [0.1, 1.0, 10.0, 100.0]:
        candidates.append(("Ridge", f"alpha={alpha}", lambda a=alpha: Pipeline([
            ("scaler", StandardScaler()),
            ("model", Ridge(alpha=a)),
        ])))
    for depth in [4, 6, 8, 12, None]:
        for leaf in [1, 10, 50]:
            candidates.append(("DecisionTree", f"max_depth={depth}, min_samples_leaf={leaf}",
                               lambda d=depth, l=leaf: DecisionTreeRegressor(
                                   max_depth=d, min_samples_leaf=l, random_state=42
                               )))
    for depth in [8, 12, 18]:
        for leaf in [1, 10]:
            candidates.append(("RandomForest", f"n_estimators=100, max_depth={depth}, min_samples_leaf={leaf}",
                               lambda d=depth, l=leaf: RandomForestRegressor(
                                   n_estimators=100, max_depth=d, min_samples_leaf=l,
                                   n_jobs=-1, random_state=42
                               )))
    for max_iter, depth, lr in [(100, 4, 0.05), (100, 6, 0.05), (200, 6, 0.05), (200, 8, 0.05)]:
        candidates.append(("HistGradientBoosting", f"max_iter={max_iter}, max_depth={depth}, lr={lr}",
                           lambda mi=max_iter, d=depth, r=lr: HistGradientBoostingRegressor(
                               max_iter=mi, max_depth=d, learning_rate=r, random_state=42
                           )))

    total_runs = len(FEATURE_GROUPS) * len(candidates)
    print(f"Running {total_runs} configurations ({len(candidates)} model configs x {len(FEATURE_GROUPS)} feature groups)...")

    results = []
    for fg_name, cols in FEATURE_GROUPS.items():
        X_train = train_df[cols].to_numpy()
        X_val = val_df[cols].to_numpy()
        p = len(cols)

        for model_family, params_str, builder in candidates:
            t0 = time.perf_counter()
            est = builder()
            est.fit(X_train, y_train)
            fit_sec = time.perf_counter() - t0

            pred_train = est.predict(X_train)
            pred_val = est.predict(X_val)

            tr_rmse = float(np.sqrt(mean_squared_error(y_train, pred_train)))
            tr_r2 = float(r2_score(y_train, pred_train))
            val_metrics = eval_regression(y_val, pred_val, p)

            results.append({
                "model_family": model_family,
                "feature_group": fg_name,
                "n_features": p,
                "params": params_str,
                "fit_time_sec": round(fit_sec, 3),
                "Train_RMSE": round(tr_rmse, 6),
                "Train_R2": round(tr_r2, 6),
                **val_metrics,
            })

    res_df = pd.DataFrame(results).sort_values("RMSE", ascending=True).reset_index(drop=True)
    res_df.to_csv(OUT_CSV, index=False)
    total_sec = time.perf_counter() - t0_all
    print(f"Completed all {len(res_df)} runs in {total_sec:.2f}s | Saved -> {OUT_CSV.resolve()}")

    print("\n=== 2. TOP 10 CONFIGURATIONS ON VALIDATION (SORTED BY RMSE) ===")
    cols_show = ["model_family", "feature_group", "n_features", "params", "Train_RMSE", "MAE", "MSE", "RMSE", "R2", "Adjusted_R2", "fit_time_sec"]
    print(res_df[cols_show].head(10).to_string(index=False))

    print("\n=== 3. BEST CONFIGURATION PER MODEL FAMILY ===")
    best_per_family = res_df.groupby("model_family", sort=False).first().reset_index()
    print(best_per_family[cols_show].to_string(index=False))

    print("\n=== 4. BEST CONFIGURATION PER FEATURE GROUP ===")
    best_per_fg = res_df.groupby("feature_group", sort=False).first().reset_index()
    print(best_per_fg[cols_show].to_string(index=False))

    print("\n=== 5. OVERFITTING CHECK (WORST 5 BY VAL RMSE) ===")
    print(res_df[cols_show].tail(5).to_string(index=False))

    winner = res_df.iloc[0]
    print("\n=== 6. VALIDATION WINNER ===")
    print(
        f"Winner: {winner['model_family']} | {winner['feature_group']} ({winner['n_features']} features) | "
        f"{winner['params']} | Val RMSE={winner['RMSE']:.6f}, MAE={winner['MAE']:.6f}, "
        f"MSE={winner['MSE']:.6f}, R2={winner['R2']:.6f}, Adj_R2={winner['Adjusted_R2']:.6f}"
    )


if __name__ == "__main__":
    main()
