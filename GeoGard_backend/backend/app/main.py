"""FastAPI entry point for the CoastGuard AI local backend."""

from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import data_service
from app.routers.coastguard import router as coastguard_router

app = FastAPI(
    title="CoastGuard AI API",
    description="Coastal shoreline observations and GIS metadata for Hammamet, Tunisia. Predictions are experimental and not scientifically validated.",
    version="1.0.0",
)

app.include_router(coastguard_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def dataset_error(error: Exception) -> HTTPException:
    return HTTPException(status_code=503, detail=str(error))


class PredictionRequest(BaseModel):
    """Input shape reserved for an experimental prediction model."""

    horizon: int = Field(default=1, ge=1, le=5)
    model_id: str = "experimental-placeholder"


@app.get("/")
def root() -> dict[str, str]:
    return {
        "message": "Welcome to CoastGuard AI API",
        "documentation": "/docs",
        "status": "running",
    }


@app.get("/api/health")
def health() -> dict[str, object]:
    datasets = {
        "current_shoreline": data_service.CURRENT_FILE,
        "historical_shorelines": data_service.HISTORICAL_FILE,
        "dataset_csv": data_service.CSV_FILE,
        "watermask": data_service.WATERMASK_FILE,
    }
    return {
        "status": "ok",
        "datasets": {name: path.exists() for name, path in datasets.items()},
    }


@app.get("/api/dashboard")
def dashboard() -> dict[str, object]:
    try:
        return data_service.dashboard_summary()
    except Exception as error:
        raise dataset_error(error) from error


@app.get("/api/shorelines/current")
def current_shoreline() -> dict[str, object]:
    try:
        return data_service.shoreline_geojson(
            data_service.CURRENT_FILE, "satellite", "2023-08-18"
        )
    except Exception as error:
        raise dataset_error(error) from error


@app.get("/api/shorelines/historical")
def historical_shorelines() -> dict[str, object]:
    try:
        return data_service.shoreline_geojson(
            data_service.HISTORICAL_FILE, "historical"
        )
    except Exception as error:
        raise dataset_error(error) from error


@app.get("/api/watermask/info")
def watermask() -> dict[str, object]:
    try:
        return data_service.watermask_info()
    except Exception as error:
        raise dataset_error(error) from error


@app.post("/api/predictions")
def experimental_prediction(request: PredictionRequest) -> dict[str, object]:
    """Explicit placeholder; never presents fabricated predictions as observations."""

    return {
        "status": "placeholder",
        "model_id": request.model_id,
        "horizon_years": request.horizon,
        "experimental": True,
        "trained": False,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "predictions": [],
        "message": "No trained or scientifically validated prediction model is connected. No prediction values were generated.",
    }

