"""
CosmicWatch ML Inference Service (FastAPI).

Loads the saved sklearn pipeline ml/models/best_model.pkl ONCE at startup and
serves predictions from it. It never retrains and never modifies the model.

Endpoints:
  GET  /health   -> service + model status
  POST /predict  -> predicted relative velocity (km/s) for one approach

Run locally:
  uvicorn main:app --host 0.0.0.0 --port 8000
"""

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, model_validator

# --- feature order: EXACTLY the columns used at training time (ml/train.py) ---
FEATURE_ORDER = ["dist", "dist_min", "dist_max", "h", "year", "month", "day"]

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR.parent / "ml" / "models" / "best_model.pkl"

model = None
model_error: Optional[str] = None


def load_model():
    """Load the serialized model once; the service never trains."""
    global model, model_error
    try:
        model = joblib.load(MODEL_PATH)
        model_error = None
        print(f"[ml-service] loaded {MODEL_PATH.name} -> {type(model).__name__}")
    except Exception as exc:  # noqa: BLE001
        model = None
        model_error = f"Failed to load model: {exc}"
        print(f"[ml-service] {model_error}")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_model()
    yield


app = FastAPI(
    title="CosmicWatch ML Inference API",
    version="1.0.0",
    description="Serves the saved Tuned Gradient Boosting model for asteroid relative-velocity prediction.",
    lifespan=lifespan,
)


class PredictRequest(BaseModel):
    """One close-approach record; same seven features the model was trained on."""

    dist: float = Field(..., gt=0, le=0.05, description="Close-approach distance (AU)")
    dist_min: float = Field(..., gt=0, description="Lower 3-sigma distance bound (AU)")
    dist_max: float = Field(..., gt=0, description="Upper 3-sigma distance bound (AU)")
    h: float = Field(..., ge=0, le=40, description="Absolute magnitude (mag)")
    year: int = Field(..., ge=1900, le=2100, description="Approach year")
    month: int = Field(..., ge=1, le=12, description="Approach month")
    day: int = Field(..., ge=1, le=31, description="Approach day")

    model_config = {"json_schema_extra": {
        "example": {
            "dist": 0.02, "dist_min": 0.0198, "dist_max": 0.0202,
            "h": 22.0, "year": 2025, "month": 6, "day": 15,
        }
    }}

    @model_validator(mode="after")
    def check_bounds(self):
        if self.dist_min > self.dist or self.dist > self.dist_max:
            raise ValueError("distance bounds must satisfy dist_min <= dist <= dist_max")
        return self


class PredictResponse(BaseModel):
    predicted_v_rel: float
    unit: str = "km/s"
    model: str
    features_used: dict


@app.get("/health")
def health():
    return {
        "status": "ok" if model is not None else "error",
        "model_loaded": model is not None,
        "model": "Tuned Gradient Boosting (best_model.pkl)",
        "error": model_error,
    }


@app.post("/predict")
def predict(req: PredictRequest):
    if model is None:
        raise HTTPException(status_code=503, detail=model_error or "Model not loaded")

    values = {f: getattr(req, f) for f in FEATURE_ORDER}
    # exact column names AND order used during training
    frame = pd.DataFrame([values], columns=FEATURE_ORDER)
    try:
        prediction = float(model.predict(frame)[0])
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}")

    return PredictResponse(
        predicted_v_rel=round(prediction, 4),
        model="Tuned Gradient Boosting",
        features_used=values,
    )
