# Final Project Report — Group G.N-9

**Project:** Project 9 — Household Electricity Consumption Prediction  
**Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: `235`)  
**Repository:** `sky-ruler/household-electricity-forecasting`  
**Live Demo:** `https://household-electricity-mlc-project.vercel.app` (API: `https://household-electricity-forecasting-a.vercel.app`)

---

## 1. Problem Statement
Accurately forecasting residential active power (`Global_active_power`, in kilowatts) helps households and local grids anticipate peak demand without relying on future measurements or physical-identity leakage. Group G.N-9 framed two complementary regression tasks on the UCI Household Electric Power Consumption dataset:

1. **Honest Any-Day / Any-Time Estimation (without `Global_intensity`):** Predict hourly `Global_active_power` (`test_same_hour`, `n = 4,981`) using only 30 non-leaky electrical sub-metering, voltage, reactive-power, ratio, log-magnitude, and cyclical calendar features — achieving **`R² = 0.881320` (`88.13%`)**, `Adjusted R² = 0.880600`, `RMSE = 0.245350 kW`, `MAE = 0.152235 kW` (`81.77%` within `±0.25 kW`, `93.90%` within `±0.50 kW`).
2. **Primary 1-Hour-Ahead Forecasting (`target_next_1h`):** Predict next-hour consumption (`test_1h`, `n = 4,558`) from `23` strictly past lagged, rolling, sub-metering, voltage, and known target-hour calendar features (`RMSE = 0.444121 kW`, `MAE = 0.305830 kW`, `R² = 0.608668`, `Adjusted R² = 0.606682`), paired with an explicit `Global_intensity` leakage proof (`R² = 0.9991`).

---

## 2. Dataset & Exploratory Data Analysis (Training Set Only)
- **Raw Audit ([`01_raw_data_audit.csv`](../outputs/tables/01_raw_data_audit.csv)):** `2,075,259` 1-minute readings across `9` columns from `2006-12-16 17:24:00` to `2010-11-26 21:02:00`. `Date` and `Time` are strictly monotonic (`0` duplicates, `0` skipped minutes). Exactly `25,979` rows (`1.2518%`) contain `?` simultaneously in all `7` numeric columns across `71` contiguous meter outages, up to `120.4 hours` (`7,226` minutes) in August 2010. `Global_intensity` correlates at `r = 0.998889` with `Global_active_power` due to AC power physics ($P \approx V \times I / 1000$).
- **Training-Set EDA ([`03_train_eda_summary.csv`](../outputs/tables/03_train_eda_summary.csv)):** Conducted strictly on `train_1h.csv` (`23,576` rows, `2006-12-23 17:00:00` to `2009-09-20 12:00:00`) with validation and test unseen:
  - Target `target_next_1h`: `mean = 1.0841 kW`, `median = 0.7619 kW`, `std = 0.9274 kW`, `IQR = 1.2512 kW`, `min = 0.1240 kW`, `max = 6.5605 kW`.
  - Diurnal rhythm: bottoms at `03:00` (`0.4411 kW`), rises at `07:00` (`1.4833 kW`), peaks at `21:00` (`1.9166 kW`) and `20:00` (`1.9070 kW`).
  - Weekday (`1.0203 kW`) vs. Weekend (`1.2473 kW`, `+22%`); Winter peak in December (`1.5191 kW`) vs. August low (`0.5655 kW`).
  - Strongest `target_next_1h` predictors: `lag_1h` (`+0.7190`), `rolling_mean_3h` (`+0.5690`), `lag_2h` (`+0.4724`), `lag_168h` (`+0.4577`), `Sub_metering_3_t` (`+0.4474`), and `lag_24h` (`+0.4346`).
- **EDA Figures:**
  - [Plot 1 — Consumption Over Time](../outputs/figures/01_consumption_over_time.png)
  - [Plot 2 — Hourly & Monthly Consumption Profile](../outputs/figures/02_hourly_monthly_profile.png)
  - [Plot 4 — Feature Correlation Heatmap](../outputs/figures/04_correlation_heatmap.png)

---

## 3. Preprocessing, Chronological Splitting & Leakage Prevention
- **Raw Data Integrity:** `household_power_consumption.txt` was never modified, moved, or renamed in place. Casting numeric columns to `float32` cut in-memory footprint from `369.99 MB` to `71.25 MB`.
- **Chronological 70 / 15 / 15 Split ([`02_split_and_feature_summary.csv`](../outputs/tables/02_split_and_feature_summary.csv)):**
  - **Train (`70%`):** `1,452,681` raw mins -> `24,074` valid hours (`>=30` valid mins/hr) -> `23,576` 1h-ahead rows (`498` boundary/outage hours dropped).
  - **Validation (`15%`):** `311,289` raw mins -> `5,102` valid hours -> `4,800` 1h-ahead rows (`302` dropped).
  - **Test (`15%`):** `311,289` raw mins -> `4,981` valid hours -> `4,558` 1h-ahead rows (`423` dropped around Aug/Sep 2010 outages).
- **Zero-Leakage Rules Enforced:**
  1. Split chronologically **before** dropping `?` rows, resampling (`min_count=30`), or fitting `StandardScaler`.
  2. Reindexed each split onto a contiguous hourly grid prior to computing lags (`1h, 2h, 3h, 24h, 168h`) and rolling statistics (`3h`, `24h`) so missing outage hours are never bridged by interpolation or shifted across gaps.
  3. Cyclical `sin`/`cos` encodings represent `hour`, `day_of_week`, `month`, and `day_of_year` cleanly across midnight and year boundaries.
  4. `Global_intensity` is excluded from both the `23`-feature 1h-ahead set and the `30`-feature Any-Day/Time ensemble.

---

## 4. Modeling & Validation Benchmark
- **120-Run Validation Grid ([`04_val_benchmark_results.csv`](../outputs/tables/04_val_benchmark_results.csv)):** Across `5` model families × `6` configurations × `4` feature groups (`F1` 5 lags -> `F2` +3 rolling -> `F3` +10 calendar -> `F4` all 23 features) trained on `train_1h` (`23,576` rows) and evaluated on `val_1h` (`4,800` rows):
  - **Validation Winner:** `HistGradientBoostingRegressor` (`max_iter=200, max_depth=6, lr=0.05`, `RANDOM_STATE=42`) on `F4_all_23_features`: `MAE = 0.355734`, `RMSE = 0.512746`, `R² = 0.668446`, `Adjusted R² = 0.666850`.
  - Every step from `F1` (`0.575069` RMSE) -> `F2` (`0.573160`) -> `F3` (`0.536569`) -> `F4` (`0.512746`) improved Adjusted $R^2$, proving all `23` features contribute real predictive signal.
  - **Overfitting Proof:** Unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) hit `Train_RMSE = 0.000000` (`Train_R² = 1.0`) but degraded to `Val_RMSE = 0.817047` (`Val_R² = 0.158132`); pruning (`max_depth=8, min_samples_leaf=50`) cut validation RMSE to `0.565029`.
- **Upgraded Any-Day/Time Ensemble (`scripts/export_same_hour_model.py`):** A 30-feature 4-model `VotingRegressor` (`HistGradientBoosting` 50% + `ExtraTrees` 20% + `RandomForest` 20% + `MLP` 10%) inside `TransformedTargetRegressor(func=np.log1p, inverse_func=np.expm1)` validated via 5-fold `TimeSeriesSplit` on `train+val` (`OOF R² = 0.8761` vs `0.8044` 7-feature baseline).

---

## 5. Final Held-Out Test Evaluation & Plots
Models were refit cleanly on `train+val` (`28,376` rows for 1h-ahead; `29,176` rows for same-hour) with locked hyperparameters and evaluated **once** on the held-out `test` split:

| Task / Model | Features | Test Rows | MAE (kW) | MSE | RMSE (kW) | $R^2$ | Adjusted $R^2$ |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Upgraded 30-feat Ensemble (No `Global_intensity`)** | 30 | 4,981 | **0.152235** | **0.060197** | **0.245350** | **0.881320** | **0.880600** |
| Baseline 7-feat HGB (No `Global_intensity`) | 7 | 4,981 | 0.199397 | 0.081408 | 0.285321 | 0.839500 | 0.839274 |
| Leaky Same-Hour Linear (WITH `Global_intensity`) | 8 | 4,981 | 0.013251 | 0.000450 | 0.021206 | 0.999113 | 0.999112 |
| **1h-Ahead `HistGradientBoosting` (Primary Winner)** | 23 | 4,558 | **0.305830** | **0.197243** | **0.444121** | **0.608668** | **0.606682** |
| 1h-Ahead `RandomForest (100, depth=18, leaf=10)` | 23 | 4,558 | 0.307528 | 0.200445 | 0.447711 | 0.602315 | 0.600298 |
| 1h-Ahead `DecisionTree (depth=8, leaf=50)` | 23 | 4,558 | 0.338880 | 0.235796 | 0.485588 | 0.532179 | 0.529806 |
| 1h-Ahead `Ridge (alpha=10)` | 23 | 4,558 | 0.355442 | 0.246840 | 0.496830 | 0.510267 | 0.507783 |
| 1h-Ahead `LinearRegression` | 23 | 4,558 | 0.355480 | 0.246874 | 0.496864 | 0.510200 | 0.507716 |

- **1h-Ahead Residuals (`Actual − Predicted`):** `mean = -0.0237 kW` (near-zero systematic bias), `median = -0.0572 kW`, `std = 0.4435 kW`, `min = -1.8925 kW`, `max = +3.5303 kW` during sudden appliance bursts.
- **Test Figures:**
  - [Plot 3 — Actual vs. Predicted Scatter](../outputs/figures/03_actual_vs_predicted.png)
  - [Plot 5 — Residual Distribution](../outputs/figures/05_residual_distribution.png)
  - [Plot 6 — Model Comparison Bar Chart](../outputs/figures/06_model_comparison_bar.png)

---

## 6. Conclusion, Limitations & Viva Readiness
- **Conclusions:** Avoiding `Global_intensity` prevents trivial physics reconstruction (`0.9991` $R^2$) and forces models to learn genuine household schedules and appliance dynamics (`88.13%` $R^2$ / `81.77%` within `±0.25 kW` for Any-Day/Time; `60.87%` $R^2$ for 1h-ahead forecasting). All pipeline steps execute reproducibly top-to-bottom in [`Project_9_Household_Electricity_Prediction.ipynb`](../notebooks/Project_9_Household_Electricity_Prediction.ipynb) (`RANDOM_STATE=42`).
- **Recorded Limitations:**
  1. Single-household French dataset (`2006–2010`); does not transfer directly to modern EV/heat-pump/solar tariffs without retraining.
  2. Multi-day outages (`71` blocks, up to `120.4 hours`) remove `423` boundary test hours because `lag_168h` strictly refuses to bridge missing gaps.
  3. Sudden unscheduled high-wattage appliance turn-ons (ovens/heaters) remain inherently noisy (`+3.53 kW` tail residual) without occupancy or appliance state-change sensors.
  4. No exogenous local weather features (temperature, cloud cover) exist in UCI ID 235, limiting seasonal forecast ceiling.
