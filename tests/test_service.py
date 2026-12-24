"""API tests for the FastAPI inference service backed by the saved pipeline."""

from pathlib import Path

import joblib
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from ml_service.main import FEATURE_ORDER, MODEL_PATH, app

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = {
    "dist": 0.02,
    "dist_min": 0.0198,
    "dist_max": 0.0202,
    "h": 22.0,
    "year": 2025,
    "month": 6,
    "day": 15,
}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_service_loads_canonical_model():
    assert MODEL_PATH == ROOT / "ml" / "models" / "best_model.pkl"
    assert MODEL_PATH.is_file()
    assert isinstance(joblib.load(MODEL_PATH), object)


def test_health_after_lifespan_startup(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "model_loaded": True,
        "model": "Tuned Gradient Boosting (best_model.pkl)",
        "error": None,
    }


def test_predict_matches_direct_pipeline_call(client):
    response = client.post("/predict", json=SAMPLE)
    assert response.status_code == 200
    body = response.json()

    loaded = joblib.load(MODEL_PATH)
    expected = float(
        loaded.predict(pd.DataFrame([SAMPLE], columns=FEATURE_ORDER))[0]
    )
    assert body["predicted_v_rel"] == round(expected, 4)
    assert body["unit"] == "km/s"
    assert body["model"] == "Tuned Gradient Boosting"
    assert body["features_used"] == SAMPLE


@pytest.mark.parametrize(
    "overrides",
    [
        {"dist": -0.01},
        {"dist": 0.0},
        {"dist": 0.06},
        {"dist_min": 0.03},
        {"dist_max": 0.01},
        {"h": -1.0},
        {"year": 1800},
        {"month": 13},
        {"day": 0},
    ],
)
def test_predict_rejects_invalid_payloads(client, overrides):
    response = client.post("/predict", json={**SAMPLE, **overrides})
    assert response.status_code == 422


def test_predict_rejects_missing_feature(client):
    payload = {key: value for key, value in SAMPLE.items() if key != "dist"}
    response = client.post("/predict", json=payload)
    assert response.status_code == 422
