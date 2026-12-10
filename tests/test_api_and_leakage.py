"""Automated API, input validation, and leakage-guardrail tests for Project 9."""

import math
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from fastapi.testclient import TestClient  # noqa: E402

from backend.main import FEATURE_NAMES, SAME_HOUR_FEATURES, PredictDayRequest, _build_day_matrix, app  # noqa: E402

client = TestClient(app)


def test_health_and_feature_counts() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["num_features"] == 23
    assert body["same_hour_features"] == 30


def test_no_global_intensity_leakage_in_production_features() -> None:
    assert "Global_intensity" not in FEATURE_NAMES
    assert "Global_intensity_t" not in FEATURE_NAMES
    assert "Global_intensity" not in SAME_HOUR_FEATURES


def test_1h_ahead_sample_and_predict_roundtrip() -> None:
    sample_res = client.get("/sample")
    assert sample_res.status_code == 200
    features = sample_res.json()["features"]
    assert len(features) == 23

    pred_res = client.post("/predict", json={"features": features})
    assert pred_res.status_code == 200
    pred_kw = pred_res.json()["prediction_kw"]
    assert math.isfinite(pred_kw) and pred_kw >= 0.0


def test_same_hour_sample_and_predict_roundtrip() -> None:
    sample_res = client.get("/sample-same-hour")
    assert sample_res.status_code == 200
    features = sample_res.json()["features"]
    assert len(features) == 30

    pred_res = client.post("/predict-same-hour", json={"features": features})
    assert pred_res.status_code == 200
    pred_kw = pred_res.json()["prediction_kw"]
    assert math.isfinite(pred_kw) and pred_kw >= 0.0


def test_predict_day_24h_curve_and_parity() -> None:
    sample = client.get("/sample-same-hour").json()
    f = sample["features"]
    date_part = sample["datetime"][:10]
    hour_val = int(f["hour"])

    day_res = client.post(
        "/predict-day",
        json={
            "date": date_part,
            "voltage": f["Voltage"],
            "global_reactive_power": f["Global_reactive_power"],
            "sub_metering_1": f["Sub_metering_1"],
            "sub_metering_2": f["Sub_metering_2"],
            "sub_metering_3": f["Sub_metering_3"],
        },
    )
    assert day_res.status_code == 200
    body = day_res.json()
    assert len(body["hours"]) == 24
    assert body["peak_kw"] >= body["low_kw"] >= 0.0

    single_res = client.post("/predict-same-hour", json={"features": f})
    assert single_res.status_code == 200
    # Sample JSON values are rounded to 6 decimals; verify close match AND exact unrounded parity
    assert abs(body["hours"][hour_val]["prediction_kw"] - single_res.json()["prediction_kw"]) < 0.02

    _, mat = _build_day_matrix(
        PredictDayRequest(
            date=date_part,
            voltage=f["Voltage"],
            global_reactive_power=f["Global_reactive_power"],
            sub_metering_1=f["Sub_metering_1"],
            sub_metering_2=f["Sub_metering_2"],
            sub_metering_3=f["Sub_metering_3"],
        )
    )
    unrounded_features = {name: float(val) for name, val in zip(SAME_HOUR_FEATURES, mat[hour_val])}
    exact_res = client.post("/predict-same-hour", json={"features": unrounded_features})
    assert exact_res.status_code == 200
    assert abs(body["hours"][hour_val]["prediction_kw"] - exact_res.json()["prediction_kw"]) < 1e-12


def test_rejects_invalid_inputs_with_422() -> None:
    bad_date = client.post(
        "/predict-day",
        json={
            "date": "2010-02-30",
            "voltage": 240.0,
            "global_reactive_power": 0.1,
            "sub_metering_1": 0.0,
            "sub_metering_2": 0.0,
            "sub_metering_3": 0.0,
        },
    )
    assert bad_date.status_code == 422

    bad_voltage = client.post(
        "/predict-day",
        json={
            "date": "2010-11-26",
            "voltage": 0.0,
            "global_reactive_power": 0.1,
            "sub_metering_1": 0.0,
            "sub_metering_2": 0.0,
            "sub_metering_3": 0.0,
        },
    )
    assert bad_voltage.status_code == 422

    sample = client.get("/sample-same-hour").json()["features"]
    missing = {k: v for k, v in sample.items() if k != "Voltage"}
    assert client.post("/predict-same-hour", json={"features": missing}).status_code == 422

    non_finite = {**sample, "Voltage": "nan"}
    assert client.post("/predict-same-hour", json={"features": non_finite}).status_code == 422
