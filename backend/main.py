"""
FastAPI inference backend for live 1-hour-ahead Household Electricity Consumption Prediction.
Group G.N-9 — Project 9 (UCI ID 235)
Reads model, feature order, and test snapshots dynamically from environment variables and exported JSONs.
"""

import json
import os
import time
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

HGB_MODEL_PATH = Path(os.getenv("HGB_MODEL_PATH", "backend/models/hgb_model.joblib"))
FORECAST_JSON_PATH = Path(os.getenv("FORECAST_JSON_PATH", "web/public/data/forecast_test.json"))
FEATURES_JSON_PATH = Path(os.getenv("FEATURES_JSON_PATH", "web/public/data/features.json"))
MODEL_VERSION = os.getenv("MODEL_VERSION", "1.0.0")
CORS_RAW = os.getenv("CORS_ALLOW_ORIGINS", "*")
CORS_ORIGINS = [o.strip() for o in CORS_RAW.split(",") if o.strip()] or ["*"]

bundle = joblib.load(HGB_MODEL_PATH)
MODEL = bundle["model"] if isinstance(bundle, dict) and "model" in bundle else bundle
MODEL_NAME = type(MODEL).__name__

features_meta = json.loads(FEATURES_JSON_PATH.read_text(encoding="utf-8"))
FEATURE_NAMES = [f["name"] for f in features_meta]

forecast_records = json.loads(FORECAST_JSON_PATH.read_text(encoding="utf-8"))
FORECAST_BY_TS = {r["target_datetime"]: r for r in forecast_records}
LATEST_TS = forecast_records[-1]["target_datetime"] if forecast_records else None

app = FastAPI(title="MLC Project 9 Inference API", version=MODEL_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    features: Dict[str, float]


@app.get("/")
def root() -> Dict[str, Any]:
    return {
        "service": "household-electricity-forecasting-api",
        "status": "ok",
        "model": MODEL_NAME,
        "docs": "/docs",
        "endpoints": ["/health", "/sample", "/predict"],
    }


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "version": MODEL_VERSION,
        "num_features": len(FEATURE_NAMES),
    }


@app.get("/sample")
def sample(ts: Optional[str] = Query(default=None, description="Target timestamp (YYYY-MM-DD HH:MM:SS)")) -> Dict[str, Any]:
    target_ts = ts or LATEST_TS
    if not target_ts or target_ts not in FORECAST_BY_TS:
        raise HTTPException(status_code=404, detail=f"Timestamp '{target_ts}' not found in test forecast.")
    rec = FORECAST_BY_TS[target_ts]
    ordered_features = {name: rec["features"][name] for name in FEATURE_NAMES}
    return {
        "target_datetime": rec["target_datetime"],
        "actual_kw": rec["actual"],
        "cached_hgb_pred_kw": rec["hgb_pred"],
        "features": ordered_features,
    }


@app.post("/predict")
def predict(req: PredictRequest) -> Dict[str, Any]:
    missing = [name for name in FEATURE_NAMES if name not in req.features]
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing required features: {missing}")

    t0 = time.perf_counter()
    row = np.array([[float(req.features[name]) for name in FEATURE_NAMES]], dtype=np.float64)
    pred_kw = float(MODEL.predict(row)[0])
    latency_ms = (time.perf_counter() - t0) * 1000.0

    return {
        "prediction_kw": pred_kw,
        "latency_ms": round(latency_ms, 3),
        "model": MODEL_NAME,
    }
