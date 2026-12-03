# Viva Story 04: Models, Feature-Set Benchmark & Metrics (What, How, Why, Where)

## 1. How We Benchmarked Without Touching the Test Set
In `notebooks/03_model_benchmark_val.py`, we trained **120 configurations** (30 model setups × 4 feature groups) strictly on `data/processed/train_1h.csv` (`23,576` rows) and scored them on `data/processed/val_1h.csv` (`4,800` rows). `test_1h.csv` remained completely untouched.

### Feature Groups Tested
1. `F1_lags_only` (5 features): `lag_1h`, `lag_2h`, `lag_3h`, `lag_24h`, `lag_168h` -> Best Val RMSE `0.5751` (`Adj_R2 = 0.5825`)
2. `F2_lags_rolling` (8 features): `F1` + `rolling_mean_3h`, `rolling_std_3h`, `rolling_mean_24h` -> Best Val RMSE `0.5732` (`Adj_R2 = 0.5850`)
3. `F3_lags_rolling_calendar` (18 features): `F2` + calendar/cyclical (`hour`, `day_of_week`, `month`, `is_weekend`, `sin`/`cos`) -> Best Val RMSE `0.5366` (`Adj_R2 = 0.6356`)
4. `F4_all_23_features` (23 features): `F3` + past hour `t` electrical/appliance readings (`Voltage_t`, `Global_reactive_power_t`, `Sub_metering_1_t`, `Sub_metering_2_t`, `Sub_metering_3_t`) -> Best Val RMSE **`0.5127`** (`Adj_R2 = 0.6669`)

**Key Takeaway:** Every feature group improved **Adjusted $R^2$**, proving that calendar cycles and past appliance sub-meterings add real forecasting power even after penalizing for extra columns.

## 2. Plain-Language Guide to the 5 Algorithms
1. **Linear Regression:** Fits a straight-line weighted sum of features. Fast (`0.034s`), interpretable baseline, but cannot capture non-linear appliance spikes (`Val RMSE = 0.5777`, `Adj_R2 = 0.5771`). **Requires `StandardScaler`** (fit on train only).
2. **Ridge Regression (`alpha=10.0`):** Linear Regression with an L2 penalty that shrinks large weights to prevent collinear features (like `lag_1h` and `rolling_mean_3h`) from destabilizing coefficients (`Val RMSE = 0.5777`, `Adj_R2 = 0.5771`). **Requires `StandardScaler`**.
3. **Decision Tree (`max_depth=8, min_samples_leaf=50`):** Splits data using yes/no threshold rules. Scale-invariant (no scaling needed). When unpruned (`max_depth=None, min_samples_leaf=1`), it memorized training data (`Train_RMSE = 0.0000`) and failed on validation (`Val_RMSE = 0.8170`). Pruning to `max_depth=8, min_samples_leaf=50` fixed the overfitting (`Val_RMSE = 0.5650`, `Adj_R2 = 0.5954`).
4. **Random Forest (`n_estimators=100, max_depth=18, min_samples_leaf=10`):** Trains 100 independent Decision Trees on random subsets of data/features and averages their predictions, cutting variance (`Val_RMSE = 0.5227`, `Adj_R2 = 0.6538`).
5. **HistGradientBoostingRegressor (`max_iter=200, max_depth=6, learning_rate=0.05`):** Builds trees **sequentially**, where each new tree learns to correct the errors (residuals) of the previous trees. **Validation Winner:** `Val RMSE = 0.5127`, `MAE = 0.3557`, `MSE = 0.2629`, `R2 = 0.6684`, `Adjusted_R2 = 0.6669`.

## 3. Plain-Language Guide to the 5 Metrics
- **MAE (`0.3557 kW`):** On average, our winning model's forecast is off by ~`0.36 kW`.
- **MSE (`0.2629 kW²`):** Average squared error; heavily punishes large mistakes.
- **RMSE (`0.5127 kW`):** Square root of MSE; brings the error back to kilowatts while still penalizing sudden appliance spikes.
- **$R^2$ (`0.6684`):** Our model explains `66.84%` of the hour-to-hour variance in unseen validation electricity usage.
- **Adjusted $R^2$ (`0.6669`):** Adjusts $R^2$ for sample size ($n = 4,800$) and feature count ($p = 23$) so adding useless features cannot fake a higher score.
