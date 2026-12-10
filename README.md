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

## 2. Export Models, Data Artifacts & UI Assets
```powershell
.\.venv\Scripts\python.exe scripts/export_same_hour_model.py
.\.venv\Scripts\python.exe scripts/export_ui_data.py
```
- `export_same_hour_model.py` trains and exports the 30-feature Any-Day/Time ensemble (`backend/models/hgb_same_hour_model.joblib`, `backend/data/same_hour_summary.json`, `backend/data/same_hour_samples.json`).
- `export_ui_data.py` exports all real tables, the training-only 24-hour profile (`hourly_profile_24h.json`), `same_hour_summary.json`, and all `6` PNG figures into `web/public/data/` and `web/public/figures/`.

## 3. Start the FastAPI Inference Backend (Port `8000`)
`backend/main.py` reads `backend/data/forecast_test.json`, `backend/data/features.json`, `backend/data/same_hour_samples.json`, and `backend/models/*.joblib` by default (configurable via env vars).
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```
- `GET /health` → model status & version
- `GET /sample?ts=...` → `23` ordered features & actual kW for a 1h-ahead test timestamp
- `POST /predict` → live 1h-ahead `HistGradientBoostingRegressor` prediction (`prediction_kw`, `latency_ms`)
- `GET /sample-same-hour?ts=...` → `30` ordered features & actual kW for an Any-Day/Time test timestamp
- `POST /predict-same-hour` → live `30`-feature Any-Day/Time ensemble prediction (`prediction_kw`, `latency_ms`)

## 4. Run & Build the Next.js + Three.js Frontend (Port `3000`)
```powershell
cd web
npm install
npm run dev
```
For production verification:
```powershell
cd web
npm run lint
npm run build
npm run start
```
Pages:
- `/` — Overview, 4 KPIs, and interactive Three.js 3D Isometric House Load model (24h training profile slider)
- `/predict` — Live prediction lab for Any-Day/Time (`88.13%` R²) and 1h-Ahead (`60.87%` R²)
- `/data` — UCI ID 235 audit, chronological `70/15/15` split table, and `Global_intensity` leakage proof
- `/models` — Held-out test metrics, filterable `120`-run validation benchmark, and click-to-zoom gallery of all `6` plots
- `/viva` — Searchable Viva Q&A, recorded limitations, and Teacher Checklist

## 5. Live Deployments & Hosting Notes (Vercel)
- **Live Frontend:** https://household-electricity-mlc-project.vercel.app (Vercel project `household-electricity-forecasting`, Root Directory `web/`, auto-deployed from `main`)
- **Live FastAPI Backend:** https://household-electricity-forecasting-a.vercel.app (Vercel project `household-electricity-forecasting-api`, Root Directory `backend/`, auto-deployed from `main`; configured as `NEXT_PUBLIC_API_URL`)
- **Render Alternative (`render.yaml`):** Build command `pip install -r backend/requirements.txt`; Start command `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`; set `CORS_ALLOW_ORIGINS` to your frontend domain.
