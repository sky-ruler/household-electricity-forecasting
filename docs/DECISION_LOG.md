# Decision Log — Group G.N-9

**Project:** Project 9: Household Electricity Consumption Prediction  
**Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: 235)

---

## Decision #1
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Primary objective set to future consumption forecasting using lagged features; secondary experiment set to current-time estimation to demonstrate data leakage with `Global_intensity`.
- **Rationale:** Satisfies the teacher's requirement for a clearly defined prediction objective while preventing trivial physical-formula leakage (since $P \approx V \times I / 1000$, using same-timestamp `Global_intensity` and `Voltage` would let the model reconstruct `Global_active_power` from Ohm's/power law rather than learning true consumption patterns).

## Decision #2
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Include Adjusted $R^2$ alongside MAE, MSE, RMSE, and $R^2$.
- **Rationale:** Explicitly listed in Group G.N-9's handwritten project brief. Adjusted $R^2$ also penalizes adding unhelpful features, making model comparisons fairer when comparing feature sets of different sizes.

## Decision #3
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Use Python 3.11.9 inside a local `.venv` virtual environment for all project work.
- **Rationale:** Maximizes package stability and avoids compatibility issues on newer Python 3.14.3. All required ML and Jupyter packages installed cleanly from prebuilt wheels without needing C/C++ compilers.

## Decision #4
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Drop `?` (missing) rows inside each split rather than interpolating across multi-day meter outages.
- **Rationale:** Stage 3 revealed 71 contiguous outage blocks, including 52-hour to 120.4-hour (5-day) blackouts. Linearly interpolating or forward-filling across 3–5 days would invent thousands of fake readings and distort both training and test evaluation. Dropping `?` rows and keeping a contiguous hourly time grid ensures lags never jump across outage gaps.

## Decision #5
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Split the raw 1-minute timeline chronologically (70% Train / 15% Validation / 15% Test) before any cleaning, resample each split independently to 1-hour intervals (`min_count=30` valid minutes per hour), and engineer 23 leakage-free 1-hour-ahead features (autoregressive lags, rolling statistics, past sub-meter/voltage readings, and cyclical calendar features).
- **Rationale:** Splitting first prevents any cross-boundary leakage; hourly resampling smooths minute-level noise and aligns with practical household forecasting; `min_count=30` prevents 1-minute fragments from distorting an entire hour's mean or sum.

## Decision #6
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Select `HistGradientBoostingRegressor` (`max_iter=200`, `max_depth=6`, `learning_rate=0.05`, `random_state=42`) using `F4_all_23_features` (all 23 engineered features) as the primary forecasting model, with `RandomForestRegressor` (`n_estimators=100`, `max_depth=18`, `min_samples_leaf=10`), `DecisionTreeRegressor` (`max_depth=8`, `min_samples_leaf=50`), `Ridge` (`alpha=10.0`), and `LinearRegression` kept for the final test-set model comparison.
- **Rationale:** Across 120 validation runs (`notebooks/03_model_benchmark_val.py`), `HistGradientBoostingRegressor` on `F4_all_23_features` achieved the lowest validation RMSE (`0.512746 kW`), lowest MAE (`0.355734 kW`), and highest Adjusted $R^2$ (`0.666850`), outperforming `RandomForest` (`0.522691`), pruned `DecisionTree` (`0.565029`), `Ridge` (`0.577698`), and `LinearRegression` (`0.577704`). Every feature group step (`F1` -> `F2` -> `F3` -> `F4`) improved Adjusted $R^2$, proving all 23 features add genuine predictive value. Unpruned `DecisionTree` (`max_depth=None, min_samples_leaf=1`) was rejected due to severe overfitting (`Train_RMSE = 0.0000` vs `Val_RMSE = 0.8170`).

## Decision #7
- **Date:** 2026-12-04
- **Group:** G.N-9
- **Decision:** Consolidate the full end-to-end pipeline into `notebooks/Project_9_Household_Electricity_Prediction.ipynb` with `RANDOM_STATE = 42` and execute it top-to-bottom via `jupyter nbconvert --execute` on the `mlc-p9` kernel.
- **Rationale:** Satisfies Rule #15 (reproducible notebook running top to bottom from a clean start) and the teacher's reproducible-code requirement while preserving all modular scripts (`notebooks/00–04*.py`).

## Decision #8
- **Date:** 2026-12-10
- **Group:** G.N-9
- **Decision:** Upgrade the Honest Same-Hour (Any Day/Time, without `Global_intensity`) model in `scripts/export_same_hour_model.py` and `notebooks/04_final_eval_and_plots_part2.py` to a 30-feature 4-model `VotingRegressor` ensemble (`HistGradientBoosting` 50% + `ExtraTrees` 20% + `RandomForest` 20% + `MLP` 10%) wrapped with `TransformedTargetRegressor` (`log1p` / `expm1`).
- **Rationale:** Validated across 5-fold `TimeSeriesSplit` CV on `train+val` (OOF $R^2 = 0.8761$ vs `0.8044` baseline), then evaluated once on `test_same_hour.csv` (with compact `compress=3` `.joblib` export at `14.6 MB`): $R^2 = 0.881320$, Adjusted $R^2 = 0.880600$, RMSE $= 0.245350$ kW, MAE $= 0.152235$ kW, with `81.77%` of predictions within $\pm 0.25$ kW and `93.90%` within $\pm 0.50$ kW — exceeding the 80% target without physical-formula leakage.

## Decision #9
- **Date:** 2026-12-10
- **Group:** G.N-9
- **Decision:** Consolidate production deployments onto the two Git-connected Vercel projects (`household-electricity-forecasting` and `household-electricity-forecasting-api`), add `POST /predict-day` vectorized 24-hour inference + silent `/` API warm-up + Scenario Presets, establish automated `pytest` + GitHub Actions CI guardrails, and finalize `docs/FINAL_REPORT.md`.
- **Rationale:** Eliminates duplicate CLI-linked Vercel projects, prevents live demo cold-start lag, guarantees zero leakage regression in CI, and completes all items on `docs/TEACHER_CHECKLIST.md`.
