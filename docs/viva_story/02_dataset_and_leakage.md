# Viva Story 02: Dataset Audit & Data Leakage (What, How, Why, Where)

## What Dataset We Are Using
- **Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: `235`), stored untouched at `household_power_consumption.txt` (`132,960,755` bytes / `126.80 MB`).
- **Dimensions:** `2,075,259` rows × `9` columns (`369.99 MB` in RAM when loaded with `pandas 3.1.2`).
- **Time Span:** `2006-12-16 17:24:00` to `2010-11-26 21:02:00` (nearly 4 years of 1-minute readings).
- **Chronological Integrity:** Strictly monotonic increasing (`True`), `0` duplicate timestamps, `0` duplicate rows, and `0` skipped minutes (`2,075,258` transitions, every single one is exactly 1 minute).

## Columns & Units
| Column | Meaning | Unit | Min | Median | Mean | Max | Std |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| `Global_active_power` | **Target:** Total household active power | kW | 0.076 | 0.602 | 1.092 | 11.122 | 1.057 |
| `Global_reactive_power` | Reactive power | kW | 0.000 | 0.100 | 0.124 | 1.390 | 0.113 |
| `Voltage` | Minute-averaged voltage | V | 223.200 | 241.010 | 240.840 | 254.150 | 3.240 |
| `Global_intensity` | Minute-averaged current | A | 0.200 | 2.600 | 4.628 | 48.400 | 4.444 |
| `Sub_metering_1` | Kitchen (dishwasher, oven, microwave) | Wh | 0.000 | 0.000 | 1.122 | 88.000 | 6.153 |
| `Sub_metering_2` | Laundry room (washer, dryer, fridge, light) | Wh | 0.000 | 0.000 | 1.299 | 80.000 | 5.822 |
| `Sub_metering_3` | Electric water heater & air conditioner | Wh | 0.000 | 1.000 | 6.458 | 31.000 | 8.437 |

- **Negative values:** `0` across all 7 numeric columns.
- **Skewness:** `Global_active_power` mean (`1.092 kW`) is much higher than median (`0.602 kW`), showing right-skewed usage (low baseline most of the day, high spikes when appliances run).

## Missing Values (`?`) Pattern
- **Count & Rate:** Exactly `25,979` rows (`1.2518%`) have `?` in **all 7 numeric columns at the same time** (entire meter outages, never partial-column missingness). `Date` and `Time` have `0` missing values.
- **Contiguous Outage Blocks:** `71` separate missing blocks. The longest outages are:
  - `2010-08-17 21:02` to `2010-08-22 21:27` (`7,226` mins / `120.4` hrs)
  - `2010-09-25 03:56` to `2010-09-28 19:12` (`5,237` mins / `87.3` hrs)
  - `2007-04-28 00:21` to `2007-04-30 14:23` (`3,723` mins / `62.0` hrs)
  - `2009-06-13 00:30` to `2009-06-15 07:34` (`3,305` mins / `55.1` hrs)
  - `2010-01-12 14:53` to `2010-01-14 19:01` (`3,129` mins / `52.1` hrs)

## Proof of `Global_intensity` Physics Leakage
On the full `2,049,280` valid rows, Pearson correlation with `Global_active_power` is:
- `Global_intensity`: **`0.998889`** (almost `1.000`!)
- `Sub_metering_3`: `0.638555`
- `Sub_metering_1`: `0.484401`
- `Sub_metering_2`: `0.434569`
- `Voltage`: `-0.399762`
- `Global_reactive_power`: `0.247017`

**Viva Explanation:** In physics, electrical power equals voltage times current ($P \approx V \times I / 1000$). Because `Global_intensity` ($I$) at the exact same minute has a `0.9989` correlation with `Global_active_power` ($P$), feeding same-minute `Global_intensity` into a model is **trivial data leakage**—the model just learns Ohm's/power law instead of forecasting electricity consumption. That is why our **primary model** forecasts future `Global_active_power` using **lagged (past) features**, while a **secondary experiment** shows the leakage effect explicitly.

## Secondary Leakage Experiment Results (`outputs/tables/06_leakage_comparison.csv`)
| Experiment | Features | Test RMSE (kW) | Test MAE (kW) | Test $R^2$ | Test Adj. $R^2$ |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Same-Hour WITH `Global_intensity` (LEAKY - Linear) | 8 | 0.0212 | 0.0133 | **0.9991** | **0.9991** |
| Same-Hour WITH `Global_intensity` (LEAKY - HGB) | 8 | 0.0213 | 0.0124 | **0.9991** | **0.9991** |
| Same-Hour WITHOUT `Global_intensity` (Baseline 7-feat HGB) | 7 | 0.2853 | 0.1994 | 0.8395 | 0.8393 |
| Same-Hour WITHOUT `Global_intensity` (Upgraded 30-feat Ensemble) | 30 | 0.2454 | 0.1522 | **0.8813** | **0.8806** |
| 1h-Ahead Forecasting (PRIMARY HONEST - HGB) | 23 | 0.4441 | 0.3058 | 0.6087 | 0.6067 |

**Key Viva Proof:** Including same-hour `Global_intensity` gives a suspiciously "perfect" $R^2 = 0.9991$ (`RMSE = 0.021 kW`), because the model is simply computing $P = V \times I / 1000$. Removing `Global_intensity` yields $R^2 = 0.8395$ with 7 features and **`0.8813`** with the 30-feature Any-Day/Time ensemble, while honest 1-hour-ahead forecasting achieves `RMSE = 0.4441 kW` ($R^2 = 0.6087$).
