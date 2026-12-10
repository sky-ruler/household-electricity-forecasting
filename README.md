# Project 9: Household Electricity Consumption Prediction (Group G.N-9)

**Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: `235`, `2,075,259` 1-minute readings from `2006-12-16` to `2010-11-26`)  
**Objectives:**
1. **Honest Any-Day/Time Prediction (Same-Hour, NO `Global_intensity`):** 30-feature 4-model `VotingRegressor` ensemble (`HistGradientBoosting` + `ExtraTrees` + `RandomForest` + `MLP` on `log1p` target) — **`R² = 0.881320` (`88.13%`)**, `Adjusted R² = 0.880600`, `RMSE = 0.245350 kW`, `MAE = 0.152235 kW` (`81.77%` within `±0.25 kW`, `93.90%` within `±0.50 kW` on `test_same_hour`, `n = 4,981`).
2. **Honest 1-Hour-Ahead Forecasting (`test_1h`, `n = 4,558`):** `HistGradientBoostingRegressor` with `23` leakage-free features — `MAE = 0.305830 kW`, `RMSE = 0.444121 kW`, `R² = 0.608668`, `Adjusted R² = 0.606682`, plus a same-hour `Global_intensity` leakage proof (`R² = 0.9991`).

---

## 1. Run the Reproducible Jupyter Notebook
```powershell
.\.venv\Scripts\jupyter.exe nbconvert --to notebook --execute --inplace notebooks/Project_9_Household_Electricity_Prediction.ipynb --ExecutePreprocessor.kernel_name=mlc-p9
```

## 2. Export Data Artifacts & Trained Models
```powershell
.\.venv\Scripts\python.exe scripts/export_same_hour_model.py
```
Exports `backend/data/same_hour_summary.json`, `backend/data/same_hour_samples.json`, and `backend/models/hgb_same_hour_model.joblib`.

## 3. Start the FastAPI Inference Backend (Port `8000`)
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```
- `GET /health` → model status & version
- `GET /sample?ts=...` → 23 ordered features & actual kW for a 1h-ahead test timestamp
- `POST /predict` → live 1h-ahead `HistGradientBoostingRegressor` prediction (`prediction_kw`, `latency_ms`)
- `GET /sample-same-hour?ts=...` → 30 ordered features & actual kW for an Any-Day/Time test timestamp
- `POST /predict-same-hour` → live 30-feature Any-Day/Time ensemble prediction (`prediction_kw`, `latency_ms`)

## 4. Deployment Notes (Backend on Render)
- **Backend (`backend/` on Render):** Build command `pip install -r backend/requirements.txt`; Start command `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`; set `CORS_ALLOW_ORIGINS` as needed.
