# Viva Prep Summary — Group G.N-9 (Q&A Quick-Reference)

**Project:** Project 9: Household Electricity Consumption Prediction (UCI ID 235)  
**Use This Before Your Viva:** Direct examiner questions paired with plain-language answers and exact numbers from our experiments.

---

## 1. Problem Framing & Regression
**Q1: Why is this a regression problem and not classification?**  
- **Answer:** Our target `Global_active_power` (`target_next_1h`) is a continuous number measured in kilowatts (`0.076` to `11.122 kW` raw; `0.124` to `6.561 kW` hourly in training), not a category label. Predicting a continuous quantity is supervised regression.

**Q2: What exact prediction task did your group define?**  
- **Answer:** Our primary task is **1-hour-ahead electricity forecasting** (`target_next_1h`): using past lagged consumption, rolling trends, past sub-meterings/voltage, and known calendar time for `t + 1h` to predict next-hour power.

---

## 2. Time Series & Chronological vs. Random Split
**Q3: Why didn't you use `train_test_split(..., shuffle=True)`?**  
- **Answer:** Because our dataset is a **time series** (`2,075,259` 1-minute readings from Dec 2006 to Nov 2010). A random split lets the model peek at future minutes/hours (e.g., training on 7:02 PM to guess 7:01 PM), which is future leakage. Instead, we split **chronologically first** into `70%` Train (`2006–2009`), `15%` Val (`2009–2010`), and `15%` Test (`May–Nov 2010`).

---

## 3. Data Cleaning, Resampling & Gap-Safe Lags
**Q4: How did you handle the `?` missing values, and why didn't you interpolate?**  
- **Answer:** Our audit found `25,979` `?` rows (`1.2518%`) occurring in `71` full meter outages—including a **5-day (120.4-hour) outage in Aug 2010** and an **87.3-hour outage in Sep 2010**. Interpolating across 5 days would invent fake data. Instead, we dropped `?` rows inside each split independently, resampled to `1h` requiring `>= 30` valid minutes (`min_count=30`), and reindexed onto a **strictly contiguous hourly clock grid** before computing lags so a lag never jumps across an outage.

**Q5: Why did you encode `hour`, `day_of_week`, and `month` using `sin` and `cos`?**  
- **Answer:** Time wraps around in a circle: `23:00` is 1 hour from `00:00`, even though `23` and `0` look far apart numerically. `sin`/`cos` places midnight and 11 PM right next to each other, which helps linear models.

---

## 4. Data Leakage & Physics Formula Proof
**Q6: Why did you exclude `Global_intensity` from your main forecasting model?**  
- **Answer:** By electrical physics, $P \approx V \times I / 1000$. On the full dataset, `Global_intensity` has a **`0.998889`** Pearson correlation with `Global_active_power`. In our secondary leakage experiment (`06_leakage_comparison.csv`), including same-hour `Global_intensity` gave a fake `R² = 0.9991` (`RMSE = 0.0212 kW`), whereas removing it gave `R² = 0.8395` with the 7-feature baseline and **`R² = 0.8813` (`RMSE = 0.2454 kW`)** with our 30-feature Any-Day/Time ensemble, while honest 1h-ahead forecasting scored `RMSE = 0.4441 kW` (`R² = 0.6087`).

---

## 5. Feature Scaling
**Q7: Why did you use `StandardScaler` for Linear/Ridge Regression, but NOT for Decision Trees, Random Forest, or HistGradientBoosting?**  
- **Answer:** Linear/Ridge models multiply features by weights, so large-scale columns like `Voltage` (~`240 V`) would dominate small-scale columns like `Global_reactive_power` (~`0.12 kW`) without scaling. Tree models split on rank-order thresholds (`Voltage > 238.5`), which are completely invariant to scaling. When we did scale for Linear/Ridge, we fit `StandardScaler` **only on the training data**.

---

## 6. Bias-Variance Tradeoff, Overfitting & Model Selection
**Q8: How did you prove and prevent overfitting?**  
- **Answer:** On validation (`val_1h.csv`), an unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) memorized the training data (`Train_RMSE = 0.0000`) but collapsed on validation (`Val_RMSE = 0.8170`, `R² = 0.1581`). Pruning to `max_depth=8, min_samples_leaf=50` fixed this (`Val_RMSE = 0.5650`, `R² = 0.5974`). Similarly, setting `min_samples_leaf=10` improved `RandomForest` over `min_samples_leaf=1`.

**Q9: Why did `HistGradientBoostingRegressor` beat `RandomForest` and `LinearRegression`?**  
- **Answer:** `LinearRegression` (`Test RMSE = 0.4969`, `R² = 0.5102`) only fits straight-line relationships. `RandomForest` (`Test RMSE = 0.4477`, `R² = 0.6023`) averages 100 independent trees to reduce variance. `HistGradientBoosting` (`Test RMSE = 0.4441`, `MAE = 0.3058`, `R² = 0.6087`) builds trees sequentially—each new tree fixes the previous trees' errors—capturing non-linear interactions between evening hours, winter months, and past appliance loads.

---

## 7. Evaluation Metrics (MAE, MSE, RMSE, R², Adjusted R²)
**Q10: Why report all 5 metrics, and especially Adjusted $R^2$?**  
- **Answer:**
  - **MAE (`0.3058 kW`):** Average absolute error in kilowatts—easy to interpret.
  - **MSE (`0.1972 kW²`) & RMSE (`0.4441 kW`):** Penalize large errors (spikes) more heavily than MAE.
  - **$R^2$ (`0.6087`):** Explains `60.87%` of test-set variance.
  - **Adjusted $R^2$ (`0.6067`):** Penalizes adding unhelpful features. On validation, adding features from `F1` (5) -> `F2` (8) -> `F3` (18) -> `F4` (23) raised `Adjusted_R2` from `0.5825` -> `0.5850` -> `0.6356` -> `0.6669`, proving all 23 features genuinely helped.
