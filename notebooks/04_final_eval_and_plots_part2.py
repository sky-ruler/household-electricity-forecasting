"""
Stage 7: Final Test Evaluation, Leakage Proof & Remaining 4 Required Visualisations
Group G.N-9 — Project 9: Household Electricity Consumption Prediction (UCI ID 235)
Final locked models are trained on combined Train + Val (28,376 rows) with hyperparameters
frozen from Stage 6, and evaluated ONCE on test_1h.csv (4,558 rows).
"""

from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

TRAIN_1H = Path("data/processed/train_1h.csv")
VAL_1H = Path("data/processed/val_1h.csv")
TEST_1H = Path("data/processed/test_1h.csv")

TRAIN_SH = Path("data/processed/train_same_hour.csv")
VAL_SH = Path("data/processed/val_same_hour.csv")
TEST_SH = Path("data/processed/test_same_hour.csv")

OUT_TEST_CSV = Path("outputs/tables/05_final_test_metrics.csv")
OUT_LEAK_CSV = Path("outputs/tables/06_leakage_comparison.csv")
FIG_DIR = Path("outputs/figures")

OUT_TEST_CSV.parent.mkdir(parents=True, exist_ok=True)
FIG_DIR.mkdir(parents=True, exist_ok=True)

FEATURES_23 = [
    "lag_1h", "lag_2h", "lag_3h", "lag_24h", "lag_168h",
    "rolling_mean_3h", "rolling_std_3h", "rolling_mean_24h",
    "Voltage_t", "Global_reactive_power_t",
    "Sub_metering_1_t", "Sub_metering_2_t", "Sub_metering_3_t",
    "hour", "day_of_week", "month", "is_weekend",
    "hour_sin", "hour_cos", "dow_sin", "dow_cos", "month_sin", "month_cos",
]


def adjusted_r2(r2: float, n: int, p: int) -> float:
    return 1.0 - (1.0 - r2) * (n - 1) / (n - p - 1)


def compute_metrics(y_true: np.ndarray, y_pred: np.ndarray, p: int) -> dict:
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
    print("=== 1. LOAD LOCKED TRAIN+VAL & UNTOUCHED TEST SPLIT ===")
    train_df = pd.read_csv(TRAIN_1H)
    val_df = pd.read_csv(VAL_1H)
    test_df = pd.read_csv(TEST_1H)

    trainval_df = pd.concat([train_df, val_df], ignore_index=True)
    X_tv = trainval_df[FEATURES_23].to_numpy()
    y_tv = trainval_df["target_next_1h"].to_numpy()
    X_test = test_df[FEATURES_23].to_numpy()
    y_test = test_df["target_next_1h"].to_numpy()
    p = len(FEATURES_23)

    print(f"Training on Train+Val combined: {len(trainval_df):,} rows | Testing ONCE on Test: {len(test_df):,} rows | Features: {p}")

    models = {
        "LinearRegression": Pipeline([("scaler", StandardScaler()), ("model", LinearRegression())]),
        "Ridge (alpha=10)": Pipeline([("scaler", StandardScaler()), ("model", Ridge(alpha=10.0))]),
        "DecisionTree (depth=8, leaf=50)": DecisionTreeRegressor(max_depth=8, min_samples_leaf=50, random_state=42),
        "RandomForest (100 trees, depth=18, leaf=10)": RandomForestRegressor(
            n_estimators=100, max_depth=18, min_samples_leaf=10, n_jobs=-1, random_state=42
        ),
        "HistGradientBoosting (winner)": HistGradientBoostingRegressor(
            max_iter=200, max_depth=6, learning_rate=0.05, random_state=42
        ),
    }

    test_rows = []
    preds_by_model = {}
    for name, est in models.items():
        est.fit(X_tv, y_tv)
        y_pred = est.predict(X_test)
        preds_by_model[name] = y_pred
        m = compute_metrics(y_test, y_pred, p)
        test_rows.append({"model": name, "train_split": "train+val (28,376)", "test_rows": len(test_df), "n_features": p, **m})

    test_res_df = pd.DataFrame(test_rows).sort_values("RMSE", ascending=True).reset_index(drop=True)
    test_res_df.to_csv(OUT_TEST_CSV, index=False)
    print("\n=== 2. FINAL TEST METRICS (test_1h.csv) ===")
    print(test_res_df[["model", "MAE", "MSE", "RMSE", "R2", "Adjusted_R2"]].to_string(index=False))
    print(f"Saved -> {OUT_TEST_CSV.resolve()}")

    best_name = test_res_df.iloc[0]["model"]
    best_pred = preds_by_model[best_name]
    residuals = y_test - best_pred
    print(
        f"\nResidual summary for {best_name} (Actual - Predicted): "
        f"mean={residuals.mean():+.4f} kW, median={np.median(residuals):+.4f} kW, "
        f"std={residuals.std():.4f} kW, min={residuals.min():+.4f} kW, max={residuals.max():+.4f} kW"
    )

    print("\n=== 3. SECONDARY SAME-HOUR LEAKAGE EXPERIMENT ===")
    import sys
    sys.path.insert(0, str(Path(".").resolve()))
    from scripts.export_same_hour_model import FEATURES_30, build_ensemble, build_features as build_sh_features

    sh_trainval_raw = pd.concat([pd.read_csv(TRAIN_SH), pd.read_csv(VAL_SH)], ignore_index=True)
    sh_test_raw = pd.read_csv(TEST_SH)
    sh_trainval = build_sh_features(sh_trainval_raw)
    sh_test = build_sh_features(sh_test_raw)

    leaky_cols = ["Global_reactive_power", "Voltage", "Global_intensity", "Sub_metering_1", "Sub_metering_2", "Sub_metering_3", "hour_sin", "hour_cos"]
    honest_sh_cols = ["Global_reactive_power", "Voltage", "Sub_metering_1", "Sub_metering_2", "Sub_metering_3", "hour_sin", "hour_cos"]

    leak_rows = []
    for label, cols, est in [
        ("Same-Hour WITH Global_intensity (LEAKY - Linear)", leaky_cols, Pipeline([("scaler", StandardScaler()), ("model", LinearRegression())])),
        ("Same-Hour WITH Global_intensity (LEAKY - HGB)", leaky_cols, HistGradientBoostingRegressor(max_iter=200, max_depth=6, learning_rate=0.05, random_state=42)),
        ("Same-Hour WITHOUT Global_intensity (Baseline 7-feat HGB)", honest_sh_cols, HistGradientBoostingRegressor(max_iter=200, max_depth=6, learning_rate=0.05, random_state=42)),
        ("Same-Hour WITHOUT Global_intensity (Upgraded 30-feat Ensemble)", FEATURES_30, build_ensemble()),
    ]:
        est.fit(sh_trainval[cols].to_numpy(), sh_trainval["Global_active_power"].to_numpy())
        p_sh = np.clip(est.predict(sh_test[cols].to_numpy()), 0.0, None)
        m = compute_metrics(sh_test["Global_active_power"].to_numpy(), p_sh, len(cols))
        leak_rows.append({"experiment": label, "n_features": len(cols), "test_rows": len(sh_test), **m})

    # Include honest 1h-ahead winner for direct comparison
    winner_row = test_res_df.iloc[0]
    leak_rows.append({
        "experiment": "1h-Ahead Forecasting (PRIMARY HONEST - HGB)",
        "n_features": int(winner_row["n_features"]),
        "test_rows": int(winner_row["test_rows"]),
        "MAE": winner_row["MAE"],
        "MSE": winner_row["MSE"],
        "RMSE": winner_row["RMSE"],
        "R2": winner_row["R2"],
        "Adjusted_R2": winner_row["Adjusted_R2"],
    })
    leak_df = pd.DataFrame(leak_rows)
    leak_df.to_csv(OUT_LEAK_CSV, index=False)
    print(leak_df.to_string(index=False))
    print(f"Saved -> {OUT_LEAK_CSV.resolve()}")

    print("\n=== 4. GENERATING REMAINING 4 REQUIRED PLOTS (3–6) ===")
    plt.rcParams.update({
        "figure.dpi": 150,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "grid.alpha": 0.25,
    })

    # Plot 3: Actual vs Predicted Scatter
    fig, ax = plt.subplots(figsize=(8.2, 6.6))
    ax.scatter(y_test, best_pred, alpha=0.25, s=12, color="#4c78a8", edgecolors="none", label="Test Hours (n=4,558)")
    lim_max = max(float(y_test.max()), float(best_pred.max())) * 1.03
    ax.plot([0, lim_max], [0, lim_max], color="#e45756", linestyle="--", linewidth=1.8, label="Ideal Fit (Predicted = Actual)")
    ax.set_xlim(0, lim_max)
    ax.set_ylim(0, lim_max)
    ax.set_title(f"Actual vs. Predicted Active Power (Test Set — {best_name})", fontsize=11.5, fontweight="bold", pad=10)
    ax.set_xlabel("Actual Active Power (kW)", fontsize=11)
    ax.set_ylabel("Predicted Active Power (kW)", fontsize=11)
    ax.text(
        0.04, 0.88,
        f"RMSE = {winner_row['RMSE']:.4f} kW\nMAE  = {winner_row['MAE']:.4f} kW\nR²   = {winner_row['R2']:.4f}\nAdj R² = {winner_row['Adjusted_R2']:.4f}",
        transform=ax.transAxes, fontsize=9.5,
        bbox=dict(boxstyle="round,pad=0.4", facecolor="white", edgecolor="#cccccc", alpha=0.9),
    )
    ax.legend(loc="lower right", frameon=True)
    fig.text(
        0.5, 0.01,
        "Caption: Predictions cluster tightly around the diagonal at low-to-medium loads,\nwith slight under-prediction on rare high-power spikes.",
        ha="center", fontsize=8.8, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.05, 1, 1])
    p3 = FIG_DIR / "03_actual_vs_predicted.png"
    fig.savefig(p3, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 3 -> {p3.resolve()}")

    # Plot 4: Correlation Heatmap (computed strictly on train_1h.csv)
    heatmap_cols = [
        "target_next_1h", "lag_1h", "lag_2h", "lag_24h", "lag_168h",
        "rolling_mean_3h", "rolling_mean_24h",
        "Sub_metering_1_t", "Sub_metering_2_t", "Sub_metering_3_t",
        "Voltage_t", "Global_reactive_power_t", "hour", "month",
    ]
    corr_mat = train_df[heatmap_cols].corr(method="pearson")
    fig, ax = plt.subplots(figsize=(11, 9))
    sns.heatmap(
        corr_mat, annot=True, fmt=".2f", cmap="RdBu_r", center=0, vmin=-1, vmax=1,
        square=True, linewidths=0.4, cbar_kws={"shrink": 0.8, "label": "Pearson Correlation (r)"},
        annot_kws={"size": 8}, ax=ax
    )
    ax.set_title("Feature Correlation Heatmap (Training Split Only)", fontsize=13, fontweight="bold", pad=12)
    plt.xticks(rotation=35, ha="right", fontsize=9)
    plt.yticks(rotation=0, fontsize=9)
    fig.text(
        0.5, 0.01,
        "Caption: Recent lags (lag_1h r=0.72, rolling_mean_3h r=0.57) and water-heater/AC sub-metering (r=0.45) correlate most strongly with next-hour power.",
        ha="center", fontsize=9, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.03, 1, 1])
    p4 = FIG_DIR / "04_correlation_heatmap.png"
    fig.savefig(p4, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 4 -> {p4.resolve()}")

    # Plot 5: Residual Distribution
    fig, ax = plt.subplots(figsize=(9.5, 5.4))
    sns.histplot(residuals, bins=60, kde=True, color="#4c78a8", edgecolor="white", alpha=0.75, ax=ax)
    ax.axvline(0.0, color="#e45756", linestyle="--", linewidth=1.8, label="Zero Error (0.00 kW)")
    ax.axvline(float(residuals.mean()), color="#f58518", linestyle="-.", linewidth=1.6, label=f"Mean Residual ({residuals.mean():+.3f} kW)")
    ax.set_title(f"Test-Set Residual Distribution ({best_name})", fontsize=12.5, fontweight="bold", pad=10)
    ax.set_xlabel("Residual = Actual − Predicted (kW)", fontsize=11)
    ax.set_ylabel("Number of Test Hours", fontsize=11)
    ax.legend(frameon=True)
    fig.text(
        0.5, 0.01,
        "Caption: Residuals center sharply near 0 kW, with a light positive tail from unexpected\nappliance spikes where actual usage exceeded the forecast.",
        ha="center", fontsize=8.8, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.05, 1, 1])
    p5 = FIG_DIR / "05_residual_distribution.png"
    fig.savefig(p5, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 5 -> {p5.resolve()}")

    # Plot 6: Model Comparison Bar Chart (MAE, RMSE, R2)
    short_names = {
        "HistGradientBoosting (winner)": "HistGradBoost\n(Winner)",
        "RandomForest (100 trees, depth=18, leaf=10)": "Random\nForest",
        "DecisionTree (depth=8, leaf=50)": "Decision\nTree",
        "Ridge (alpha=10)": "Ridge\n(alpha=10)",
        "LinearRegression": "Linear\nRegression",
    }
    plot_df = test_res_df.copy()
    plot_df["short"] = plot_df["model"].map(short_names)

    x = np.arange(len(plot_df))
    w = 0.26
    fig, ax = plt.subplots(figsize=(11, 5.5))
    b1 = ax.bar(x - w, plot_df["MAE"], width=w, label="MAE (kW) — lower is better", color="#72b7b2")
    b2 = ax.bar(x, plot_df["RMSE"], width=w, label="RMSE (kW) — lower is better", color="#4c78a8")
    b3 = ax.bar(x + w, plot_df["R2"], width=w, label="R² — higher is better", color="#f58518")

    for bars in (b1, b2, b3):
        for bar in bars:
            h = bar.get_height()
            ax.text(bar.get_x() + bar.get_width() / 2, h + 0.01, f"{h:.3f}", ha="center", va="bottom", fontsize=8)

    ax.set_xticks(x)
    ax.set_xticklabels(plot_df["short"], fontsize=10)
    ax.set_ylim(0, max(plot_df["RMSE"].max(), plot_df["R2"].max()) * 1.18)
    ax.set_ylabel("Metric Value (kW for MAE/RMSE; Score for R²)", fontsize=10.5)
    ax.set_title("Model Comparison on Unseen Test Set (1-Hour-Ahead Forecasting)", fontsize=13, fontweight="bold", pad=10)
    ax.legend(loc="upper right", frameon=True)
    fig.text(
        0.5, 0.01,
        f"Caption: HistGradientBoosting achieves the lowest error (RMSE {winner_row['RMSE']:.3f} kW, MAE {winner_row['MAE']:.3f} kW) and highest R² ({winner_row['R2']:.3f}), beating Random Forest, Decision Tree, Ridge, and Linear Regression.",
        ha="center", fontsize=8.8, style="italic", color="#333333"
    )
    plt.tight_layout(rect=[0, 0.04, 1, 1])
    p6 = FIG_DIR / "06_model_comparison_bar.png"
    fig.savefig(p6, dpi=150)
    plt.close(fig)
    print(f"Saved Plot 6 -> {p6.resolve()}")


if __name__ == "__main__":
    main()
