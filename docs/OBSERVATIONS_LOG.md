# Observations & Anomaly Log — Group G.N-9

A running log of every subtle finding, data quirk, missing-value pattern, and hardware/software note discovered during the project for the final report and viva.

---

## Stage 1: Workspace & Environment Inspection (2026-12-04)

### Hardware & OS
- **Workspace Path:** `C:\Users\skyru\Desktop\Projects\MLC Project IX`
- **OS:** Microsoft Windows 11 Home Single Language (64-bit, Build 26300)
- **CPU:** 13th Gen Intel(R) Core(TM) i7-13650HX (14 cores, 20 logical processors)
- **RAM:** 23.71 GB total physical RAM; 8.09 GB available at inspection time (~15.6 GB already in use by OS/background apps — worth noting before loading 2M+ row DataFrames or training large Random Forests).
- **Disk:** C: drive has 63.34 GB free out of 474.71 GB total (plenty of space for the 126.80 MB dataset and outputs).

### Software & Python Environment
- **Git:** `git version 2.54.0.windows.1` (installed and working).
- **Default Python (`python` on PATH):** Python 3.14.3 (`C:\Python314\python.exe`).
- **Secondary Python (`py -3.11`):** Python 3.11.9 (`C:\Users\skyru\AppData\Local\Programs\Python\Python311\python.exe`).
- **Installed Packages (Python 3.14.3):**
  - `numpy`: `2.4.3`
  - `pandas`: **NOT INSTALLED**
  - `matplotlib`: **NOT INSTALLED**
  - `seaborn`: **NOT INSTALLED**
  - `scikit-learn`: **NOT INSTALLED**
  - `jupyter` / `notebook` / `jupyterlab`: **NOT INSTALLED** (`jupyter` CLI not found on PATH)
- **Installed Packages (Python 3.11.9):** None of the data science packages (`pandas`, `numpy`, `matplotlib`, `seaborn`, `scikit-learn`, `jupyter`) are installed yet.
- **Note / Risk:** Python 3.14.3 is very recent; before installing packages in Stage 2, we should verify prebuilt wheel availability or consider creating a project virtual environment (`.venv`) using Python 3.11.9 or 3.14.3 so all dependencies install cleanly without needing C/C++ build tools.

### Raw Dataset Discovery
- **File Found:** `C:\Users\skyru\Desktop\Projects\MLC Project IX\household_power_consumption.txt`
- **Size:** 132,960,755 bytes (126.80 MB)
- **Other Workspace File:** `ML_Project_Catalogue_for_Students.pdf` (458,236 bytes) is also present in the workspace root.
- **Handling Note:** The raw `.txt` file is currently in the workspace root and has NOT been modified, renamed, or moved.

---

## Stage 2: Stable Virtual Environment on Python 3.11.9 (2026-12-04)

### Virtual Environment & Package Installation
- **Virtual Environment:** `C:\Users\skyru\Desktop\Projects\MLC Project IX\.venv` created using Python `3.11.9` (`C:\Users\skyru\AppData\Local\Programs\Python\Python311\python.exe`).
- **Pip Upgrade:** Upgraded `pip` from `24.0` to `26.3` inside `.venv`.
- **Installed Core Package Versions (all verified via import inside `.venv`):**
  - `pandas`: `3.1.2`
  - `numpy`: `2.4.6`
  - `matplotlib`: `3.11.2`
  - `seaborn`: `0.13.2`
  - `scikit-learn`: `1.9.1` (plus `scipy 1.17.1`, `joblib 1.6.0`, `threadpoolctl 3.8.0`)
  - `ipykernel`: `7.4.0`
  - `jupyter`: `1.1.1` (`jupyterlab 4.6.7`, `nbconvert 7.17.2`)
  - `notebook`: `7.6.5`
- **Pip Warnings / Notices:** No dependency conflicts or build errors occurred; all packages installed cleanly from prebuilt `win_amd64` / `py3-none-any` wheels. Download speeds were modest (~25 KB/s to ~717 KB/s), so the full install took several minutes.
- **Jupyter Kernel:** Registered `mlc-p9` (`"Python 3.11 (MLC Project 9)"`) in `C:\Users\skyru\AppData\Roaming\jupyter\kernels\mlc-p9`.

### Disk & Memory Notes
- **`.venv` Size:** `613.90 MB` on disk.
- **Disk Space:** `C:` free disk space went from `63.34 GB` (Stage 1) to `58.29 GB` (Stage 2) due to `.venv` and pip's download cache.
- **Memory:** `7.99 GB` available RAM out of `23.71 GB` total. Keep memory usage in mind when loading the 2M+ row dataset into `pandas` (using `float32` or explicit dtypes if needed).

---

## Stage 3: Raw Dataset Audit (2026-12-04)

### Dimensions, Memory & Chronology
- **Script:** `notebooks/00_raw_data_audit.py` (read-only; `household_power_consumption.txt` untouched).
- **Summary Table:** `outputs/tables/01_raw_data_audit.csv`.
- **Shape:** `2,075,259` rows × `9` columns (`Date`, `Time`, `Global_active_power`, `Global_reactive_power`, `Voltage`, `Global_intensity`, `Sub_metering_1`, `Sub_metering_2`, `Sub_metering_3`).
- **RAM Footprint (`deep=True`):** `369.99 MB` (`387,965,784` bytes) with `Date`/`Time` as `str` and numeric columns as `float64`.
- **Date Range:** `2006-12-16 17:24:00` to `2010-11-26 21:02:00`.
- **Chronological Integrity:** Strictly monotonic increasing (`True`), `0` duplicate timestamps, `0` duplicate rows, `0` skipped minutes (`2,075,258` transitions, all exactly 1 minute).

### Missing Values (`?`) & Outage Blocks
- **Missing Count:** Exactly `25,979` rows (`1.2518%`) have `?` in **all 7 numeric columns simultaneously**; `Date` and `Time` have `0` missing values.
- **Contiguous Outages:** `71` contiguous missing blocks total. Longest blocks:
  - `2010-08-17 21:02:00` to `2010-08-22 21:27:00` (`7,226` mins / `120.4` hrs)
  - `2010-09-25 03:56:00` to `2010-09-28 19:12:00` (`5,237` mins / `87.3` hrs)
  - `2007-04-28 00:21:00` to `2007-04-30 14:23:00` (`3,723` mins / `62.0` hrs)
  - `2009-06-13 00:30:00` to `2009-06-15 07:34:00` (`3,305` mins / `55.1` hrs)
  - `2010-01-12 14:53:00` to `2010-01-14 19:01:00` (`3,129` mins / `52.1` hrs)
- **Stage 4 Implication:** `2010-08` and `2010-09` have large multi-day outages near the end of the dataset (likely in the chronological test set), so we must handle missing blocks carefully without leaking across time.

### Summary Statistics & Leakage Verification
- **Negative Values:** `0` across all 7 numeric columns.
- **`Global_active_power`:** `min = 0.076`, `median = 0.602`, `mean = 1.091615`, `max = 11.122`, `std = 1.057294` kW (right-skewed).
- **Pearson Correlations with `Global_active_power`:** `Global_intensity = 0.998889` (physics-formula leakage confirmed), `Sub_metering_3 = 0.638555`, `Sub_metering_1 = 0.484401`, `Sub_metering_2 = 0.434569`, `Voltage = -0.399762`, `Global_reactive_power = 0.247017`.

---

## Stage 4: Chronological Splitting, Cleaning, Resampling & Feature Engineering (2026-12-04)

### Script & Outputs
- **Script:** `notebooks/01_preprocess_and_features.py`
- **Summary Table:** `outputs/tables/02_split_and_feature_summary.csv`
- **Processed Datasets (ignored by Git via `.gitignore`):**
  - Primary 1h-ahead forecasting: `data/processed/train_1h.csv`, `val_1h.csv`, `test_1h.csv` (`23` input features + `target_next_1h`)
  - Secondary same-hour leakage demo: `data/processed/train_same_hour.csv`, `val_same_hour.csv`, `test_same_hour.csv`

### Exact Split Boundaries & Row Counts
- **Raw Memory Optimization:** Casting the 7 numeric columns to `float32` reduced RAM footprint from `369.99 MB` to **`71.25 MB`**.
- **Train (70%):**
  - Raw 1-min: `1,452,681` rows (`2006-12-16 17:24:00` to `2009-09-20 12:44:00`) | Dropped `?`: `8,344` mins | Valid mins: `1,444,337`
  - Hourly grid: `24,212` hrs | Valid (`>=30` mins): `24,074` hrs | Incomplete/outage: `138` hrs
  - Final `train_1h.csv`: **`23,576`** rows (`498` valid hours dropped at split/outage boundaries) | Target range: `2006-12-23 17:00:00` to `2009-09-20 12:00:00`
- **Validation (15%):**
  - Raw 1-min: `311,289` rows (`2009-09-20 12:45:00` to `2010-04-24 16:53:00`) | Dropped `?`: `5,167` mins | Valid mins: `306,122`
  - Hourly grid: `5,189` hrs | Valid (`>=30` mins): `5,102` hrs | Incomplete/outage: `87` hrs
  - Final `val_1h.csv`: **`4,800`** rows (`302` valid hours dropped at boundaries) | Target range: `2009-09-27 13:00:00` to `2010-04-24 16:00:00`
- **Test (15%):**
  - Raw 1-min: `311,289` rows (`2010-04-24 16:54:00` to `2010-11-26 21:02:00`) | Dropped `?`: `12,468` mins | Valid mins: `298,821`
  - Hourly grid: `5,190` hrs | Valid (`>=30` mins): `4,981` hrs | Incomplete/outage: `209` hrs
  - Final `test_1h.csv`: **`4,558`** rows (`423` valid hours dropped at boundaries) | Target range: `2010-05-01 17:00:00` to `2010-11-26 20:00:00`

### Subtle Notes & Warnings
- `pandas 3.1.2` emitted `Pandas4Warning: DatetimeIndex.dayofweek is deprecated... Use DatetimeIndex.day_of_week instead`.
- Notice how `lag_168h` (7 days) causes each outage block to also invalidate the 168 hours *following* the outage (e.g., `423` valid hours dropped in Test around the Aug/Sep 2010 outages), which is the exact expected cost of strictly preventing lag leakage across gaps.

---

## Stage 5: Training-Set EDA & First Two Required Visualisations (2026-12-04)

### Script & Outputs
- **Script:** `notebooks/02_eda_and_plots_part1.py` (run strictly on `data/processed/train_1h.csv`, `23,576` rows, `2006-12-23 17:00` to `2009-09-20 12:00`).
- **Summary Table:** `outputs/tables/03_train_eda_summary.csv`
- **Figures:** `outputs/figures/01_consumption_over_time.png`, `outputs/figures/02_hourly_monthly_profile.png`

### Key EDA Findings
- **Target (`target_next_1h`) Stats:** `mean = 1.0841 kW`, `median = 0.7619 kW`, `std = 0.9274 kW`, `IQR = 1.2512 kW` (`Q25 = 0.3232`, `Q75 = 1.5743`), `min = 0.1240 kW`, `max = 6.5605 kW`.
- **High-Load Spikes:** Top 5 hourly peaks in training all occurred in late-autumn/winter evenings (18:00–21:00): `2008-11-23 18:00` (`6.5605 kW`), `2009-01-16 20:00` (`6.5196 kW`), `2008-02-02 19:00` (`6.4960 kW`), `2007-12-23 19:00` (`6.4880 kW`), `2007-02-22 21:00` (`6.3639 kW`).
- **Daily Profile:** Lowest at `03:00` (`0.4411 kW`), morning bump at `07:00` (`1.4833 kW`), highest at `21:00` (`1.9166 kW`) and `20:00` (`1.9070 kW`).
- **Weekday vs. Weekend:** Weekdays average `1.0203 kW` (`n = 16,952`) vs. Weekends `1.2473 kW` (`n = 6,624`, ~22% higher).
- **Monthly Seasonality:** Highest in **December** (`1.5191 kW`) and **January** (`1.4721 kW`); lowest in **August** (`0.5655 kW`) and **July** (`0.6938 kW`).
- **Top Correlations with `target_next_1h`:** `lag_1h` (`+0.7190`), `rolling_mean_3h` (`+0.5690`), `lag_2h` (`+0.4724`), `lag_168h` (`+0.4577`), `Sub_metering_3_t` (`+0.4474`), `lag_24h` (`+0.4346`).
- **Matplotlib Note:** Script executed cleanly with `Agg` non-interactive backend and zero warnings.

---

## Stage 6: Systematic Model & Feature-Group Benchmark on Validation Split (2026-12-04)

### Script, Runtime & Outputs
- **Script:** `notebooks/03_model_benchmark_val.py` (`train_1h.csv`: `23,576` rows; `val_1h.csv`: `4,800` rows; `test_1h.csv` untouched).
- **Total Runs:** `120` configurations (`30` model configs × `4` feature groups) completed in **`71.23s`** on 14-core / 20-thread CPU with zero warnings or memory issues.
- **Results Table:** `outputs/tables/04_val_benchmark_results.csv`.

### Validation Winner & Family Comparison (All Best on `F4_all_23_features`)
1. **`HistGradientBoosting` (`max_iter=200, max_depth=6, lr=0.05`):** `Train_RMSE = 0.4584`, `Val MAE = 0.355734`, `MSE = 0.262908`, `RMSE = 0.512746`, `R2 = 0.668446`, `Adjusted_R2 = 0.666850` (`3.381s`).
2. **`RandomForest` (`n_estimators=100, max_depth=18, min_samples_leaf=10`):** `Train_RMSE = 0.4160`, `Val MAE = 0.358664`, `MSE = 0.273206`, `RMSE = 0.522691`, `R2 = 0.655461`, `Adjusted_R2 = 0.653801` (`1.677s`).
3. **`DecisionTree` (`max_depth=8, min_samples_leaf=50`):** `Train_RMSE = 0.5514`, `Val MAE = 0.385947`, `MSE = 0.319258`, `RMSE = 0.565029`, `R2 = 0.597384`, `Adjusted_R2 = 0.595445` (`0.136s`).
4. **`Ridge` (`alpha=10.0`, scaled):** `Train_RMSE = 0.5889`, `Val MAE = 0.414153`, `MSE = 0.333735`, `RMSE = 0.577698`, `R2 = 0.579128`, `Adjusted_R2 = 0.577101` (`0.017s`).
5. **`LinearRegression` (scaled):** `Train_RMSE = 0.5889`, `Val MAE = 0.414134`, `MSE = 0.333742`, `RMSE = 0.577704`, `R2 = 0.579119`, `Adjusted_R2 = 0.577092` (`0.034s`).

### Feature-Group Progression & Overfitting Findings
- **Feature Progression:** `F1_lags_only` (`0.575069`) -> `F2_lags_rolling` (`0.573160`) -> `F3_lags_rolling_calendar` (`0.536569`) -> `F4_all_23_features` (`0.512746`). Biggest single jump came from adding calendar/cyclical features (`F2 -> F3`), followed by adding past electrical/sub-metering readings (`F3 -> F4`).
- **Overfitting Proof:** Unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) hit `Train_RMSE = 0.000000` across all 4 feature groups while scoring `Val_RMSE = 0.8170` to `0.8501` (`R2 = 0.0886` to `0.1581`). Similarly, `RandomForest` with `min_samples_leaf=1, max_depth=18` overfit (`Train_RMSE = 0.2315`, `Val_RMSE = 0.5260`) compared to `min_samples_leaf=10` (`Val_RMSE = 0.5227`).

---

## Stage 7: Final Test Evaluation, Remaining 4 Plots & Leakage Proof (2026-12-04)

### Script & Outputs
- **Script:** `notebooks/04_final_eval_and_plots_part2.py` (trained locked models on `train_1h + val_1h` = `28,376` rows; evaluated ONCE on `test_1h.csv` = `4,558` rows).
- **Tables:** `outputs/tables/05_final_test_metrics.csv`, `outputs/tables/06_leakage_comparison.csv`.
- **Figures:** `03_actual_vs_predicted.png`, `04_correlation_heatmap.png`, `05_residual_distribution.png`, `06_model_comparison_bar.png`.

### Final Test Metrics & Residuals
- **`HistGradientBoosting (winner)`:** `MAE = 0.305830`, `MSE = 0.197243`, `RMSE = 0.444121`, `R2 = 0.608668`, `Adjusted_R2 = 0.606682`.
- **`RandomForest (100 trees, depth=18, leaf=10)`:** `MAE = 0.307528`, `MSE = 0.200445`, `RMSE = 0.447711`, `R2 = 0.602315`, `Adjusted_R2 = 0.600298`.
- **`DecisionTree (depth=8, leaf=50)`:** `MAE = 0.338880`, `MSE = 0.235796`, `RMSE = 0.485588`, `R2 = 0.532179`, `Adjusted_R2 = 0.529806`.
- **`Ridge (alpha=10)`:** `MAE = 0.355442`, `MSE = 0.246840`, `RMSE = 0.496830`, `R2 = 0.510267`, `Adjusted_R2 = 0.507783`.
- **`LinearRegression`:** `MAE = 0.355480`, `MSE = 0.246874`, `RMSE = 0.496864`, `R2 = 0.510200`, `Adjusted_R2 = 0.507716`.
- **Residuals (`Actual - Predicted`):** `mean = -0.0237 kW`, `median = -0.0572 kW`, `std = 0.4435 kW`, `min = -1.8925 kW`, `max = +3.5303 kW`.
- **Val-vs-Test Shift Note:** Test RMSE (`0.4441 kW`) is lower than Val RMSE (`0.5127 kW`) because Test (`May–Nov 2010`) covers warmer summer months with lower absolute power swings, while Test $R^2$ (`0.6087` vs `0.6684`) is slightly lower due to lower total variance in summer.

### Leakage Experiment Gap
- Same-hour WITH `Global_intensity`: `R2 = 0.999113` (Linear) / `0.999103` (HGB), `RMSE = 0.0212 kW` / `0.0213 kW`.
- Same-hour WITHOUT `Global_intensity` (Baseline 7-feat HGB): `R2 = 0.839500`, `RMSE = 0.2853 kW`.
- Same-hour WITHOUT `Global_intensity` (Upgraded 30-feat Ensemble): `R2 = 0.881320`, `RMSE = 0.2454 kW`.
- Honest 1h-ahead forecasting: `R2 = 0.608668`, `RMSE = 0.4441 kW`.
