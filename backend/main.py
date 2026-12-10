"""
FastAPI inference backend for live 1-hour-ahead Household Electricity Consumption Prediction.
Group G.N-9 — Project 9 (UCI ID 235)
Reads model, feature order, and test snapshots dynamically from environment variables and exported JSONs.
"""

from datetime import datetime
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


class PredictDayRequest(BaseModel):
    date: str
    voltage: float
    global_reactive_power: float
    sub_metering_1: float
    sub_metering_2: float
    sub_metering_3: float


@app.get("/")
def root() -> Dict[str, Any]:
    return {
        "service": "household-electricity-forecasting-api",
        "status": "ok",
        "model": MODEL_NAME,
        "docs": "/docs",
        "endpoints": ["/health", "/sample", "/predict", "/sample-same-hour", "/predict-same-hour", "/predict-day"],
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


def _build_day_matrix(req: PredictDayRequest) -> tuple[str, np.ndarray]:
    try:
        parsed_date = datetime.strptime(req.date.strip(), "%Y-%m-%d")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Invalid date format or calendar date; expected YYYY-MM-DD") from exc

    sensors = {
        "voltage": float(req.voltage),
        "global_reactive_power": float(req.global_reactive_power),
        "sub_metering_1": float(req.sub_metering_1),
        "sub_metering_2": float(req.sub_metering_2),
        "sub_metering_3": float(req.sub_metering_3),
    }
    invalid = [k for k, v in sensors.items() if not math.isfinite(v)]
    if invalid:
        raise HTTPException(status_code=422, detail=f"Non-finite sensor values: {invalid}")
    if sensors["voltage"] <= 0:
        raise HTTPException(status_code=422, detail="Voltage must be positive (> 0)")
    neg = [k for k in ("global_reactive_power", "sub_metering_1", "sub_metering_2", "sub_metering_3") if sensors[k] < 0]
    if neg:
        raise HTTPException(status_code=422, detail=f"Negative sensor values are invalid: {neg}")

    s1 = sensors["sub_metering_1"]
    s2 = sensors["sub_metering_2"]
    s3 = sensors["sub_metering_3"]
    sub_total = s1 + s2 + s3
    day_of_week = parsed_date.weekday()
    month = parsed_date.month
    day_of_year = parsed_date.timetuple().tm_yday
    is_weekend = 1.0 if day_of_week >= 5 else 0.0

    rows = []
    for hour in range(24):
        feat_map = {
            "Global_reactive_power": sensors["global_reactive_power"],
            "Voltage": sensors["voltage"],
            "Sub_metering_1": s1,
            "Sub_metering_2": s2,
            "Sub_metering_3": s3,
            "sub_total": sub_total,
            "sub_1_ratio": s1 / (sub_total + 1.0),
            "sub_2_ratio": s2 / (sub_total + 1.0),
            "sub_3_ratio": s3 / (sub_total + 1.0),
            "sub_1_active": 1.0 if s1 > 0 else 0.0,
            "sub_2_active": 1.0 if s2 > 0 else 0.0,
            "sub_3_active": 1.0 if s3 > 0 else 0.0,
            "reactive_per_volt": sensors["global_reactive_power"] / (sensors["voltage"] + 1e-6),
            "log_sub_total": math.log1p(sub_total),
            "log_sub_1": math.log1p(s1),
            "log_sub_2": math.log1p(s2),
            "log_sub_3": math.log1p(s3),
            "hour": float(hour),
            "day_of_week": float(day_of_week),
            "month": float(month),
            "day_of_year": float(day_of_year),
            "is_weekend": is_weekend,
            "hour_sin": math.sin(2.0 * math.pi * hour / 24.0),
            "hour_cos": math.cos(2.0 * math.pi * hour / 24.0),
            "dow_sin": math.sin(2.0 * math.pi * day_of_week / 7.0),
            "dow_cos": math.cos(2.0 * math.pi * day_of_week / 7.0),
            "month_sin": math.sin(2.0 * math.pi * month / 12.0),
            "month_cos": math.cos(2.0 * math.pi * month / 12.0),
            "doy_sin": math.sin(2.0 * math.pi * day_of_year / 365.25),
            "doy_cos": math.cos(2.0 * math.pi * day_of_year / 365.25),
        }
        rows.append([feat_map[name] for name in SAME_HOUR_FEATURES])

    return parsed_date.strftime("%Y-%m-%d"), np.array(rows, dtype=np.float64)


@app.post("/predict-day")
def predict_day(req: PredictDayRequest) -> Dict[str, Any]:
    date_iso, matrix = _build_day_matrix(req)

    t0 = time.perf_counter()
    preds = SAME_HOUR_MODEL.predict(matrix)
    latency_ms = (time.perf_counter() - t0) * 1000.0

    hours = [{"hour": h, "prediction_kw": max(0.0, float(preds[h]))} for h in range(24)]
    peak = max(hours, key=lambda x: x["prediction_kw"])
    low = min(hours, key=lambda x: x["prediction_kw"])

    return {
        "date": date_iso,
        "hours": hours,
        "peak_hour": peak["hour"],
        "peak_kw": peak["prediction_kw"],
        "low_hour": low["hour"],
        "low_kw": low["prediction_kw"],
        "latency_ms": round(latency_ms, 3),
        "model": type(SAME_HOUR_MODEL).__name__,
    }
