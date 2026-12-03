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

## Remaining Plots (To Be Generated in Modeling Stage)
- [ ] 3. Actual vs. predicted scatter plot
- [ ] 4. Correlation heatmap
- [ ] 5. Residual distribution plot
- [ ] 6. Model comparison bar chart
