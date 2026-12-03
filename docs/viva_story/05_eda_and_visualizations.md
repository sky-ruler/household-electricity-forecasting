# Viva Story 05: EDA & Visualizations (What, How, Why, Where)

## Why We Ran EDA on the Training Split Only
We ran `notebooks/02_eda_and_plots_part1.py` **strictly on `data/processed/train_1h.csv`** (`23,576` hourly rows from `2006-12-23` to `2009-09-20`) without touching Validation or Test data. That prevents "test peeking"—making sure none of our exploration or feature intuition is biased by 2010 test patterns.

## Key Training-Set EDA Findings (`outputs/tables/03_train_eda_summary.csv`)
- **Overall Distribution:** `mean = 1.0841 kW`, `median = 0.7619 kW`, `std = 0.9274 kW`, `IQR = 1.2512 kW`, `min = 0.1240 kW`, `max = 6.5605 kW` (right-skewed: most hours are quiet, with evening/winter appliance spikes).
- **Weekday vs. Weekend:** Weekdays average `1.0203 kW` (`median 0.7067 kW`, `n = 16,952`), while weekends are ~22% higher at `1.2473 kW` (`median 0.9093 kW`, `n = 6,624`) because people are home all day.
- **Top Correlated Features with `target_next_1h`:**
  1. `lag_1h`: `r = +0.7190`
  2. `rolling_mean_3h`: `r = +0.5690`
  3. `lag_2h`: `r = +0.4724`
  (Followed by `lag_168h` at `+0.4577`, `Sub_metering_3_t` at `+0.4474`, and `lag_24h` at `+0.4346`.)

## Completed Plots (2 of 6)

### 1. Consumption Over Time (`outputs/figures/01_consumption_over_time.png`)
- **What It Shows:** Hourly `Global_active_power` (`kW`) across the 2006–2009 training timeline with a 7-day rolling average overlay.
- **Plain-Language Interpretation:** Household electricity usage repeats a clear seasonal wave—rising in winter (Nov–Feb) and dropping sharply in summer (Jul–Aug), with short-lived spikes up to ~`6.56 kW`.

### 2. Hourly & Monthly Consumption Profile (`outputs/figures/02_hourly_monthly_profile.png`)
- **What It Shows:** Left panel shows average/median usage by hour of day (`0`–`23`); right panel shows average usage by month (`Jan`–`Dec`).
- **Plain-Language Interpretation:** Demand is lowest overnight (`03:00` at `0.4411 kW`), rises around breakfast (`07:00` at `1.4833 kW`), and peaks in the evening (`21:00` at `1.9166 kW` and `20:00` at `1.9070 kW`). Seasonally, **December (`1.5191 kW`)** and **January (`1.4721 kW`)** are the highest months, while **August (`0.5655 kW`)** is the lowest (likely summer holiday travel / no heating).

## Completed Plots (6 of 6 — All Required Visualisations)

### 3. Actual vs. Predicted Scatter Plot (`outputs/figures/03_actual_vs_predicted.png`)
- **What It Shows:** Scatter plot of actual vs. predicted `Global_active_power` (`kW`) across all `4,558` unseen test hours for `HistGradientBoosting (winner)`, with the ideal `Predicted = Actual` dashed diagonal line.
- **Plain-Language Interpretation:** Most points cluster tightly around the diagonal at low-to-medium loads (`0.2–2.5 kW`), showing strong accuracy (`RMSE = 0.4441 kW`, `R² = 0.6087`), with slight under-prediction on rare sudden spikes above `3.5 kW`.

### 4. Feature Correlation Heatmap (`outputs/figures/04_correlation_heatmap.png`)
- **What It Shows:** Pearson correlation matrix computed strictly on `train_1h.csv` across `target_next_1h` and key lag, rolling, sub-metering, voltage, and calendar features.
- **Plain-Language Interpretation:** Recent past power (`lag_1h` `r = +0.72`, `rolling_mean_3h` `r = +0.57`) and water-heater/AC sub-metering (`Sub_metering_3_t` `r = +0.45`) have the strongest positive links with next-hour usage, while `Voltage_t` has a mild negative correlation (`r = -0.29`).

### 5. Residual Distribution Plot (`outputs/figures/05_residual_distribution.png`)
- **What It Shows:** Histogram and KDE curve of test-set prediction errors (`Residual = Actual − Predicted` in `kW`) for `HistGradientBoosting (winner)`.
- **Plain-Language Interpretation:** Errors peak sharply around `0.0 kW` (`mean = -0.0237 kW`, `median = -0.0572 kW`), proving the model is nearly unbiased; the light right tail comes from unpredictable appliance turn-ons.

### 6. Model Comparison Bar Chart (`outputs/figures/06_model_comparison_bar.png`)
- **What It Shows:** Side-by-side comparison of `MAE` (`kW`), `RMSE` (`kW`), and `R²` across all 5 evaluated models on `test_1h.csv`.
- **Plain-Language Interpretation:** `HistGradientBoosting` wins across every metric (`RMSE = 0.444 kW`, `MAE = 0.306 kW`, `R² = 0.609`), followed closely by `RandomForest` (`RMSE = 0.448 kW`), with pruned `DecisionTree` (`0.486 kW`), `Ridge` (`0.497 kW`), and `LinearRegression` (`0.497 kW`) trailing.
