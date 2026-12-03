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
