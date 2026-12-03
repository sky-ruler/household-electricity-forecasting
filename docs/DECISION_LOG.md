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
