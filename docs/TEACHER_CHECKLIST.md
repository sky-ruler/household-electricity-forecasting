# Teacher & Project Brief Checklist — Group G.N-9

**Project:** Project 9: Household Electricity Consumption Prediction  
**Dataset:** UCI Individual Household Electric Power Consumption (ID 235)  
**Target Variable:** `Global_active_power`

---

## 1. Dataset & Problem Framing
- [ ] Use UCI Dataset ID 235 (`household_power_consumption.txt`) without modifying, renaming, or moving the raw file in place.
- [ ] Target variable is `Global_active_power` (kilowatts).
- [ ] Clearly define primary prediction objective: future consumption forecasting using lagged features (plus secondary experiment demonstrating data leakage with `Global_intensity`).

## 2. Data Splitting & Leakage Prevention
- [ ] Perform **chronological train-test split** (past data for training, future data for testing) **before** any preprocessing, imputation, or scaling.
- [ ] Verify **no future leakage** (no random shuffling across time, no fitting scalers/imputers on the test set, no same-timestamp `Global_intensity` in the primary forecasting model).

## 3. Evaluation Metrics
- [ ] Mean Absolute Error (MAE)
- [ ] Mean Squared Error (MSE)
- [ ] Root Mean Squared Error (RMSE)
- [ ] Coefficient of Determination ($R^2$)
- [ ] Adjusted $R^2$ (explicitly required in Group G.N-9 handwritten brief)

## 4. Required Visualizations (6 Plots)
- [ ] 1. Consumption over time (time-series plot of `Global_active_power`)
- [ ] 2. Hourly / monthly consumption profile
- [ ] 3. Actual vs. predicted scatter plot
- [ ] 4. Correlation heatmap
- [ ] 5. Residual distribution plot
- [ ] 6. Model comparison bar chart

## 5. Reproducibility & Report Deliverables
- [ ] Reproducible code (clean notebooks/scripts with fixed random seeds where applicable and clear execution order).
- [ ] Complete report sections (Problem Statement, Dataset & EDA, Preprocessing & Leakage Prevention, Modeling, Evaluation & Plots, Conclusion & Viva Readiness).
