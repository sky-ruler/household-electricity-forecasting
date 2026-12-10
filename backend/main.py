"""
FastAPI inference backend for live 1-hour-ahead Household Electricity Consumption Prediction.
Group G.N-9 — Project 9 (UCI ID 235)
Reads model, feature order, and test snapshots dynamically from environment variables and exported JSONs.
"""

import json
import math
import os
import time
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent
HGB_MODEL_PATH = Path(os.getenv("HGB_MODEL_PATH", str(BASE_DIR / "models" / "hgb_model.joblib")))
FORECAST_JSON_PATH = Path(os.getenv("FORECAST_JSON_PATH", str(BASE_DIR / "data" / "forecast_test.json")))
FEATURES_JSON_PATH = Path(os.getenv("FEATURES_JSON_PATH", str(BASE_DIR / "data" / "features.json")))
HGB_SAME_HOUR_MODEL_PATH = Path(os.getenv("HGB_SAME_HOUR_MODEL_PATH", str(BASE_DIR / "models" / "hgb_same_hour_model.joblib")))
SAME_HOUR_SAMPLES_PATH = Path(os.getenv("SAME_HOUR_SAMPLES_PATH", str(BASE_DIR / "data" / "same_hour_samples.json")))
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

same_hour_bundle = joblib.load(HGB_SAME_HOUR_MODEL_PATH)
SAME_HOUR_MODEL = same_hour_bundle["model"] if isinstance(same_hour_bundle, dict) else same_hour_bundle
SAME_HOUR_FEATURES = same_hour_bundle["features"] if isinstance(same_hour_bundle, dict) else []
same_hour_records = json.loads(SAME_HOUR_SAMPLES_PATH.read_text(encoding="utf-8"))
SAME_HOUR_BY_TS = {r["datetime"]: r for r in same_hour_records}
LATEST_SAME_HOUR_TS = same_hour_records[-1]["datetime"] if same_hour_records else None

app = FastAPI(title="MLC Project 9 Inference API", version=MODEL_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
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
        "endpoints": ["/health", "/sample", "/predict", "/sample-same-hour", "/predict-same-hour"],
    }


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "version": MODEL_VERSION,
        "num_features": len(FEATURE_NAMES),
        "same_hour_model": type(SAME_HOUR_MODEL).__name__,
        "same_hour_features": len(SAME_HOUR_FEATURES),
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


def _validate_and_vectorize(features: Dict[str, float], ordered_names: list[str]) -> np.ndarray:
    missing = [name for name in ordered_names if name not in features]
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing required features: {missing}")

    values: list[float] = []
    invalid: list[str] = []
    for name in ordered_names:
        val = float(features[name])
        if not math.isfinite(val):
            invalid.append(name)
        values.append(val)
    if invalid:
        raise HTTPException(status_code=422, detail=f"Non-finite feature values: {invalid}")
    return np.array([values], dtype=np.float64)


@app.post("/predict")
def predict(req: PredictRequest) -> Dict[str, Any]:
    row = _validate_and_vectorize(req.features, FEATURE_NAMES)

    t0 = time.perf_counter()
    pred_kw = max(0.0, float(MODEL.predict(row)[0]))
    latency_ms = (time.perf_counter() - t0) * 1000.0

    return {
        "prediction_kw": pred_kw,
        "latency_ms": round(latency_ms, 3),
        "model": MODEL_NAME,
    }


@app.get("/sample-same-hour")
def sample_same_hour(ts: Optional[str] = Query(default=None, description="Timestamp (YYYY-MM-DD HH:MM:SS)")) -> Dict[str, Any]:
    target_ts = ts or LATEST_SAME_HOUR_TS
    if not target_ts or target_ts not in SAME_HOUR_BY_TS:
        raise HTTPException(status_code=404, detail=f"Timestamp '{target_ts}' not found in same-hour samples.")
    rec = SAME_HOUR_BY_TS[target_ts]
    return {
        "datetime": rec["datetime"],
        "actual_kw": rec["actual"],
        "cached_pred_kw": rec["pred"],
        "features": rec["features"],
    }


@app.post("/predict-same-hour")
def predict_same_hour(req: PredictRequest) -> Dict[str, Any]:
    row = _validate_and_vectorize(req.features, SAME_HOUR_FEATURES)

    t0 = time.perf_counter()
    pred_kw = max(0.0, float(SAME_HOUR_MODEL.predict(row)[0]))
    latency_ms = (time.perf_counter() - t0) * 1000.0

    return {
        "prediction_kw": pred_kw,
        "latency_ms": round(latency_ms, 3),
        "model": type(SAME_HOUR_MODEL).__name__,
    }
