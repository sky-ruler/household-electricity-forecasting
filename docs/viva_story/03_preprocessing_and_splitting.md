# Viva Story 03: Preprocessing, Splitting & Feature Engineering (What, How, Why, Where)

## 1. Why We Split Chronologically First (70% / 15% / 15%)
Before touching missing values, resampling, or computing any averages, we sliced the raw `2,075,259` 1-minute rows strictly in time order:
- **Train (70%):** `1,452,681` rows (`2006-12-16 17:24:00` to `2009-09-20 12:44:00`)
- **Validation (15%):** `311,289` rows (`2009-09-20 12:45:00` to `2010-04-24 16:53:00`)
- **Test (15%):** `311,289` rows (`2010-04-24 16:54:00` to `2010-11-26 21:02:00`)

**Why?** In real life, you train on the past and predict the future. Splitting first guarantees zero information from 2010 ever leaks into 2006–2009 training.

## 2. Why We Dropped `?` Rows Instead of Guessing Across 5-Day Gaps
Our audit found `25,979` `?` rows (`1.25%`) grouped into 71 meter outages—including a **120.4-hour (5-day) outage in August 2010** and an **87.3-hour outage in September 2010**. If we used linear interpolation or forward-fill across 5 days, we would be making up fake electricity usage. Instead, we dropped `?` rows inside each split independently (`8,344` in Train, `5,167` in Val, `12,468` in Test).

## 3. Why We Resampled to 1-Hour Intervals (`min_count=30`)
Minute-by-minute power has noisy spikes (e.g., a microwave turning on for 90 seconds). Resampling to `1h` gives a cleaner, more practical forecasting horizon (`target_next_1h`):
- Power (`Global_active_power`, `Global_reactive_power`), `Voltage`, and `Global_intensity` use the **hourly mean**.
- Sub-meterings (`Sub_metering_1`, `2`, `3`) are recorded in Watt-hours per minute, so they use the **hourly sum**.
- Requiring at least **30 valid minutes per hour** ensures that an hour with only 2–3 surviving minutes before an outage is marked incomplete (`NaN`) rather than distorting the hourly total/average.

## 4. How We Prevented Lags from Jumping Across Outage Gaps
If you drop missing hours *before* calling `.shift(1)`, then the hour after a 5-day outage would treat 5 days ago as "1 hour ago"! To prevent that:
1. We reindexed each split onto a **strictly contiguous 1-hour clock grid** (`Train`: `24,212` hrs, `Val`: `5,189` hrs, `Test`: `5,190` hrs) where outage hours remain `NaN`.
2. We computed all lags (`lag_1h`, `lag_2h`, `lag_3h`, `lag_24h`, `lag_168h`) and rolling windows (`rolling_mean_3h`, `rolling_std_3h`, `rolling_mean_24h`) **on that contiguous grid**.
3. Only *after* computing lags did we drop rows with any `NaN` (`498` boundary/outage-adjacent hours dropped in Train, `302` in Val, `423` in Test), leaving:
   - **Train (`train_1h.csv`):** `23,576` clean rows
   - **Validation (`val_1h.csv`):** `4,800` clean rows
   - **Test (`test_1h.csv`):** `4,558` clean rows

## 5. Why Every Engineered Feature Matters (23 Features Total)
- **Autoregressive Lags (`lag_1h`, `lag_2h`, `lag_3h`, `lag_24h`, `lag_168h`):** Electricity usage has strong inertia—what the house used 1–3 hours ago, at the same hour yesterday (`24h`), and at the same hour last week (`168h`) are the strongest honest predictors of the next hour.
- **Rolling Statistics (`rolling_mean_3h`, `rolling_std_3h`, `rolling_mean_24h`):** Capture recent trend (rising/falling usage) and volatility (steady baseline vs. spiky appliance activity) strictly up to hour `t`.
- **Past Electrical & Appliance Lags (`Voltage_t`, `Global_reactive_power_t`, `Sub_metering_1_t`, `Sub_metering_2_t`, `Sub_metering_3_t`):** Tell the model *which* appliances (kitchen, laundry, water heater/AC) were active in hour `t`—without using leaky same-hour `Global_intensity`.
- **Calendar & Cyclical Features (`hour`, `day_of_week`, `month`, `is_weekend`, `hour_sin/cos`, `dow_sin/cos`, `month_sin/cos`):** Computed for the **target timestamp `t + 1h`** (which we always know in advance!), using sine/cosine so 23:00 and 00:00 sit right next to each other on a circle.
