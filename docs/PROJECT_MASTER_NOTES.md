# Project Master Notes — Group G.N-9 (Raw Chronological & Technical Record)

**Project:** Project 9: Household Electricity Consumption Prediction  
**Group:** G.N-9  
**Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: 235)  
**Primary Target:** `Global_active_power` (kW) — framed as 1-hour-ahead forecasting (`target_next_1h`)  
**Report Status:** No fixed report template yet; this file preserves every verified fact, metric, file path, and design choice for future report assembly and viva defense.

---

## 1. Environment & Hardware Facts (Stages 1–2)
- **Workspace:** `C:\Users\skyru\Desktop\Projects\MLC Project IX`
- **OS & CPU:** Microsoft Windows 11 Home Single Language (64-bit, Build 26300); 13th Gen Intel Core i7-13650HX (14 cores, 20 logical processors).
- **RAM & Disk:** `23.71 GB` total RAM (`7.99–8.09 GB` available during sessions); `63.34 GB` free disk before `.venv` -> `58.29 GB` free after `.venv` (`613.90 MB`).
- **Python Choice:** System default was Python `3.14.3` (`C:\Python314\python.exe`, only `numpy 2.4.3`), so we created `.venv` using **Python `3.11.9`** (`C:\Users\skyru\AppData\Local\Programs\Python\Python311\python.exe`) to guarantee stable prebuilt wheels.
- **Installed Packages in `.venv`:** `pandas 3.1.2`, `numpy 2.4.6`, `matplotlib 3.11.2`, `seaborn 0.13.2`, `scikit-learn 1.9.1`, `ipykernel 7.4.0`, `jupyter 1.1.1`, `notebook 7.6.5`, `jupyterlab 4.6.7`, `scipy 1.17.1`, `pip 26.3`.
- **Jupyter Kernel:** `mlc-p9` (`"Python 3.11 (MLC Project 9)"`) registered at `C:\Users\skyru\AppData\Roaming\jupyter\kernels\mlc-p9`.
- **Network Note:** `pip install` ran over a mobile hotspot (~25–717 KB/s), taking several minutes, but all wheels installed cleanly with zero build errors.
- **Git:** `git version 2.54.0.windows.1`; `.gitignore` excludes `.venv/`, `__pycache__/`, `.ipynb_checkpoints/`, `household_power_consumption.txt`, `data/raw/*`, `data/processed/*`, and `*.zip`.

---

## 2. Raw Dataset Audit Facts (Stage 3)
- **Raw File:** `household_power_consumption.txt` (`132,960,755` bytes / `126.80 MB`), **untouched in place**.
- **Dimensions & Memory:** `2,075,259` rows × `9` columns (`369.99 MB` in RAM as `float64`; reduced to `71.25 MB` when cast to `float32`).
- **Columns:** `Date`, `Time`, `Global_active_power` (kW), `Global_reactive_power` (kW), `Voltage` (V), `Global_intensity` (A), `Sub_metering_1` (Wh, kitchen), `Sub_metering_2` (Wh, laundry), `Sub_metering_3` (Wh, water heater/AC).
- **Timeline Integrity:** `2006-12-16 17:24:00` to `2010-11-26 21:02:00`; strictly monotonic increasing (`True`), `0` duplicate timestamps, `0` duplicate rows, `0` skipped minutes (`2,075,258` 1-minute transitions).
- **Missing Values (`?`):** Exactly `25,979` rows (`1.2518%`) have `?` in **all 7 numeric columns simultaneously** across `71` contiguous outage blocks (`0` missing in `Date`/`Time`). Longest outages: `2010-08-17 21:02`–`2010-08-22 21:27` (`7,226` mins / `120.4` hrs) and `2010-09-25 03:56`–`2010-09-28 19:12` (`5,237` mins / `87.3` hrs).
- **Summary Stats (`Global_active_power`):** `min = 0.076`, `median = 0.602`, `mean = 1.091615`, `max = 11.122`, `std = 1.057294` kW (`0` negative values across all columns).
- **Physics Leakage Proof (Full Raw Dataset):** Pearson correlation between `Global_active_power` and `Global_intensity` is **`0.998889`** ($P \approx V \times I / 1000$).

---

## 3. Chronological Split, Resampling & Feature Engineering (Stage 4)
- **Script:** `notebooks/01_preprocess_and_features.py` -> `outputs/tables/02_split_and_feature_summary.csv`.
- **Chronological Split BEFORE Cleaning (70% / 15% / 15%):**
  - **Train:** `1,452,681` raw mins (`2006-12-16 17:24:00` -> `2009-09-20 12:44:00`), dropped `8,344` `?` mins -> `24,212` hourly grid -> `24,074` valid hrs (`>=30` mins/hr) -> **`23,576`** final 1h-ahead rows (`498` boundary/outage-adjacent hrs dropped).
  - **Validation:** `311,289` raw mins (`2009-09-20 12:45:00` -> `2010-04-24 16:53:00`), dropped `5,167` `?` mins -> `5,189` hourly grid -> `5,102` valid hrs -> **`4,800`** final 1h-ahead rows (`302` dropped).
  - **Test:** `311,289` raw mins (`2010-04-24 16:54:00` -> `2010-11-26 21:02:00`), dropped `12,468` `?` mins -> `5,190` hourly grid -> `4,981` valid hrs -> **`4,558`** final 1h-ahead rows (`423` dropped).
- **Gap-Safe Feature Design (`23` features + `target_next_1h`):**
  - **Lags (5):** `lag_1h`, `lag_2h`, `lag_3h`, `lag_24h`, `lag_168h` (computed on contiguous hourly clock grid so lags never jump across outages).
  - **Rolling (3):** `rolling_mean_3h`, `rolling_std_3h`, `rolling_mean_24h`.
  - **Past Electrical/Sub-meterings at hour `t` (5):** `Voltage_t`, `Global_reactive_power_t`, `Sub_metering_1_t`, `Sub_metering_2_t`, `Sub_metering_3_t` (`Global_intensity` excluded).
  - **Calendar & Cyclical for target `t+1h` (10):** `hour`, `day_of_week`, `month`, `is_weekend`, `hour_sin`, `hour_cos`, `dow_sin`, `dow_cos`, `month_sin`, `month_cos`.
- **Secondary Leakage Datasets:** `data/processed/{train,val,test}_same_hour.csv` (`24,074` / `5,102` / `4,981` rows).
- **Pandas Note:** `pandas 3.1.2` emitted `Pandas4Warning` for `DatetimeIndex.dayofweek` (to be replaced by `day_of_week` in future pandas).

---

## 4. Training-Set EDA & Visualisations (Stages 5 & 7)
- **EDA Scope:** Strictly `data/processed/train_1h.csv` (`23,576` rows) — zero val/test peeking (`notebooks/02_eda_and_plots_part1.py` -> `outputs/tables/03_train_eda_summary.csv`).
- **Key Train Numbers:** `mean = 1.0841 kW`, `median = 0.7619 kW`, `std = 0.9274 kW`, `IQR = 1.2512 kW`, `min = 0.1240 kW`, `max = 6.5605 kW`. Peak hour: `21:00` (`1.9166 kW`); lowest: `03:00` (`0.4411 kW`). Peak month: **Dec** (`1.5191 kW`); lowest: **Aug** (`0.5655 kW`). Weekday mean `1.0203 kW` vs. Weekend `1.2473 kW` (+22%).
- **Top Train Correlations with `target_next_1h`:** `lag_1h` (`+0.7190`), `rolling_mean_3h` (`+0.5690`), `lag_2h` (`+0.4724`), `lag_168h` (`+0.4577`), `Sub_metering_3_t` (`+0.4474`).
- **All 6 Required Plots (`outputs/figures/`):**
  1. `01_consumption_over_time.png`: Hourly `target_next_1h` + 7-day rolling mean across Dec 2006–Sep 2009.
  2. `02_hourly_monthly_profile.png`: 2-panel hourly (0–23) and monthly (Jan–Dec) load profiles.
  3. `03_actual_vs_predicted.png`: Test-set actual vs. predicted scatter (`HistGradientBoosting`).
  4. `04_correlation_heatmap.png`: Training-set Pearson correlation heatmap.
  5. `05_residual_distribution.png`: Test-set residual histogram + KDE (`mean = -0.0237 kW`, `std = 0.4435 kW`).
  6. `06_model_comparison_bar.png`: Test-set `MAE`, `RMSE`, and `R²` bar chart across all 5 models.

---

## 5. Validation Benchmark & Final Held-Out Test Results (Stages 6 & 7)
- **Validation Benchmark (`notebooks/03_model_benchmark_val.py` -> `04_val_benchmark_results.csv`):** `120` runs (`30` configs × `4` feature groups) in `71.23s`.
  - Feature-group progression (best Val RMSE): `F1_lags_only` (`0.575069`) -> `F2_lags_rolling` (`0.573160`) -> `F3_lags_rolling_calendar` (`0.536569`) -> `F4_all_23_features` (`0.512746`, `Adj_R2 = 0.666850`).
  - Overfitting proof: unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) hit `Train_RMSE = 0.0000` vs. `Val_RMSE = 0.8170` (`R2 = 0.1581`).
- **Final Held-Out Test Evaluation (`notebooks/04_final_eval_and_plots_part2.py` -> `05_final_test_metrics.csv`):**
  Trained locked models on `Train + Val` (`28,376` rows) and evaluated **once** on `test_1h.csv` (`4,558` rows):
  - **`HistGradientBoosting (winner)` (`max_iter=200, max_depth=6, lr=0.05`):** `MAE = 0.305830`, `MSE = 0.197243`, `RMSE = 0.444121`, `R2 = 0.608668`, `Adjusted_R2 = 0.606682`
  - **`RandomForest` (`100` trees, `depth=18`, `leaf=10`):** `MAE = 0.307528`, `MSE = 0.200445`, `RMSE = 0.447711`, `R2 = 0.602315`, `Adjusted_R2 = 0.600298`
  - **`DecisionTree` (`depth=8`, `leaf=50`):** `MAE = 0.338880`, `MSE = 0.235796`, `RMSE = 0.485588`, `R2 = 0.532179`, `Adjusted_R2 = 0.529806`
  - **`Ridge` (`alpha=10`):** `MAE = 0.355442`, `MSE = 0.246840`, `RMSE = 0.496830`, `R2 = 0.510267`, `Adjusted_R2 = 0.507783`
  - **`LinearRegression`:** `MAE = 0.355480`, `MSE = 0.246874`, `RMSE = 0.496864`, `R2 = 0.510200`, `Adjusted_R2 = 0.507716`
- **Leakage Comparison (`outputs/tables/06_leakage_comparison.csv`):**
  - Same-hour WITH `Global_intensity` (Linear): `RMSE = 0.021206`, `R2 = 0.999113`
  - Same-hour WITH `Global_intensity` (HGB): `RMSE = 0.021335`, `R2 = 0.999103`
  - Same-hour WITHOUT `Global_intensity` (Baseline 7-feat HGB): `RMSE = 0.285321`, `R2 = 0.839500`
  - Same-hour WITHOUT `Global_intensity` (Upgraded 30-feat Ensemble): `RMSE = 0.245350`, `R2 = 0.881320`
  - 1h-Ahead Forecasting (Primary Honest HGB): `RMSE = 0.444121`, `R2 = 0.608668`

---

## 6. Git History & File Inventory
- **Commits on `main` (Stages 1–7):**
  - `6867c5a` — Stage 1: Initialize workspace and documentation structure for Group G.N-9
  - `403af71` — Stage 2: Set up Python 3.11.9 virtual environment and required ML packages
  - `22ecd2a` — Stage 3: Complete raw dataset audit and create domain-organized viva story docs
  - `2c11084` — Stage 4: Implement leakage-free chronological split, hourly resampling, and feature engineering
  - `3adb46a` — Stage 5: Complete training-set EDA and generate first two required visualisations
  - `0e40945` — Stage 6: Run structured model and feature-set benchmark on validation split
  - `ec1bda6` — Stage 7: Evaluate on test set, generate remaining 4 plots, and log leakage comparison
- **Key Project Files:**
  - Scripts: `notebooks/00_raw_data_audit.py`, `01_preprocess_and_features.py`, `02_eda_and_plots_part1.py`, `03_model_benchmark_val.py`, `04_final_eval_and_plots_part2.py`
  - Tables: `outputs/tables/01_raw_data_audit.csv` through `06_leakage_comparison.csv`
  - Figures: `outputs/figures/01_consumption_over_time.png` through `06_model_comparison_bar.png`
  - Docs: `docs/DECISION_LOG.md`, `TEACHER_CHECKLIST.md`, `OBSERVATIONS_LOG.md`, `LEARNING.md`, `docs/viva_story/01–05.md`, `PROJECT_MASTER_NOTES.md`, `VIVA_PREP_SUMMARY.md`
