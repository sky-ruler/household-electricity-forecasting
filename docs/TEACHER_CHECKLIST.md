# Teacher & Project Brief Checklist — Group G.N-9

**Project:** Project 9: Household Electricity Consumption Prediction  
**Dataset:** UCI Individual Household Electric Power Consumption (ID 235)  
**Target Variable:** `Global_active_power`

---

## 1. Dataset & Problem Framing
- [x] Use UCI Dataset ID 235 (`household_power_consumption.txt`) without modifying, renaming, or moving the raw file in place.
- [x] Target variable is `Global_active_power` (kilowatts) — framed as `target_next_1h` (1-hour-ahead forecasting) in `notebooks/01_preprocess_and_features.py`.
- [x] Clearly define primary prediction objective: future consumption forecasting using lagged features (plus secondary experiment demonstrating data leakage with `Global_intensity`).

## 2. Data Splitting & Leakage Prevention
- [x] Perform **chronological train-test split** (past data for training, future data for testing: 70% Train / 15% Val / 15% Test) **before** any preprocessing, imputation, or scaling (`notebooks/01_preprocess_and_features.py`).
- [x] Verify **no future leakage** (contiguous hourly grid lags, training-only EDA in `notebooks/02_eda_and_plots_part1.py`, no same-timestamp `Global_intensity` in primary features).

## 3. Evaluation Metrics
- [x] Mean Absolute Error (MAE) — `outputs/tables/04_val_benchmark_results.csv`, `05_final_test_metrics.csv`
- [x] Mean Squared Error (MSE) — `outputs/tables/04_val_benchmark_results.csv`, `05_final_test_metrics.csv`
- [x] Root Mean Squared Error (RMSE) — `outputs/tables/04_val_benchmark_results.csv`, `05_final_test_metrics.csv`
- [x] Coefficient of Determination ($R^2$) — `outputs/tables/04_val_benchmark_results.csv`, `05_final_test_metrics.csv`
- [x] Adjusted $R^2$ (explicitly required in Group G.N-9 handwritten brief) — `outputs/tables/04_val_benchmark_results.csv`, `05_final_test_metrics.csv`

## 4. Required Visualizations (6 Plots)
- [x] 1. Consumption over time (`outputs/figures/01_consumption_over_time.png`)
- [x] 2. Hourly / monthly consumption profile (`outputs/figures/02_hourly_monthly_profile.png`)
- [x] 3. Actual vs. predicted scatter plot (`outputs/figures/03_actual_vs_predicted.png`)
- [x] 4. Correlation heatmap (`outputs/figures/04_correlation_heatmap.png`)
- [x] 5. Residual distribution plot (`outputs/figures/05_residual_distribution.png`)
- [x] 6. Model comparison bar chart (`outputs/figures/06_model_comparison_bar.png`)

## 5. Reproducibility & Report Deliverables
- [x] Reproducible code (`notebooks/Project_9_Household_Electricity_Prediction.ipynb` executed top-to-bottom via `jupyter nbconvert` with `mlc-p9` kernel & `RANDOM_STATE=42`, backed by modular scripts `notebooks/00–04*.py`).
- [x] Complete report sections (Problem Statement, Dataset & EDA, Preprocessing & Leakage Prevention, Modeling, Evaluation & Plots, Conclusion & Viva Readiness) — documented in `docs/FINAL_REPORT.md` with exact tables (`outputs/tables/01..06*.csv`) and plots (`outputs/figures/01..06*.png`).
