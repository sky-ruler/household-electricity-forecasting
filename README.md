# Project 9: Household Electricity Consumption Prediction (Group G.N-9)

**Dataset:** UCI Individual Household Electric Power Consumption (Dataset ID: `235`, `2,075,259` 1-minute readings from `2006-12-16` to `2010-11-26`)  
**Objective:** Honest 1-hour-ahead forecasting of `Global_active_power` (`kW`) using `23` leakage-free features, plus a secondary same-hour `Global_intensity` leakage proof.  
**Winner Model (`test_1h`, `n = 4,558`):** `HistGradientBoostingRegressor` — `MAE = 0.305830 kW`, `RMSE = 0.444121 kW`, `R² = 0.608668`, `Adjusted R² = 0.606682`.

---

## 1. Run the Reproducible Jupyter Notebook
```powershell
.\.venv\Scripts\jupyter.exe nbconvert --to notebook --execute --inplace notebooks/Project_9_Household_Electricity_Prediction.ipynb --ExecutePreprocessor.kernel_name=mlc-p9
```

## 2. Export Web JSON Artifacts & Trained Model
```powershell
.\.venv\Scripts\python.exe scripts/export_web_artifacts.py
```
Outputs `13` JSON files in `web/public/data/`, copies `6` figures to `web/public/figures/`, and saves `backend/models/hgb_model.joblib`.

## 3. Start the FastAPI Inference Backend (Port `8000`)
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```
- `GET /health` → model status & version
- `GET /sample?ts=...` → 23 ordered features & actual kW for a test timestamp
- `POST /predict` → live `HistGradientBoostingRegressor` prediction (`prediction_kw`, `latency_ms`)

## 4. Run & Build the Next.js Showcase App (Port `3000`)
```powershell
cd web
npx tsx scripts/verify-metrics.ts
npm run lint
npm run build
npm run start
```
Open `http://localhost:3000/` (full 8-section interactive instrument; press `P` for Present Mode, `/` for Viva Q&A search) or `http://localhost:3000/viva`.

## 5. Deployment Notes (Vercel + Render)
- **Frontend (`web/` on Vercel):** Set Root Directory to `web`, Framework Preset `Next.js`, and environment variable `NEXT_PUBLIC_API_URL` to your deployed Render backend URL.
- **Backend (`backend/` on Render):** Build command `pip install -r backend/requirements.txt`; Start command `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`; set `CORS_ALLOW_ORIGINS` to your Vercel domain.
