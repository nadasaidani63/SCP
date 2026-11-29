"""CoastGuard AI - read-only endpoints for the validated Hammamet transect dataset.

Place at app/routers/coastguard.py and put the three data files in
app/data/coastguard/:
  - transects_summary.geojson
  - transect_observations_validated.csv
  - data_quality_report.json

There is deliberately no /predict endpoint: the 1985-2015 data (30 m) shows no
detectable shoreline change, so it cannot support a predictive model.
"""
from functools import lru_cache
from pathlib import Path
import json

import pandas as pd
from fastapi import APIRouter, HTTPException

DATA = Path(__file__).resolve().parent.parent / "data" / "coastguard"
router = APIRouter(prefix="/coastguard", tags=["coastguard"])

NOTICE = (
    "Experimental. Historical data (30 m) shows no detectable shoreline change; "
    "values are observations with uncertainty, not predictions."
)


@lru_cache
def _geojson():
    return json.loads((DATA / "transects_summary.geojson").read_text(encoding="utf-8"))


@lru_cache
def _obs():
    return pd.read_csv(DATA / "transect_observations_validated.csv")


@lru_cache
def _report():
    return json.loads((DATA / "data_quality_report.json").read_text(encoding="utf-8"))


@router.get("/quality")
def quality():
    return _report()


@router.get("/observations")
def observations():
    """Return the validated historical offset observations for charting."""
    return json.loads(_obs().to_json(orient="records"))


@router.get("/transects")
def transects(status: str | None = None):
    feats = _geojson()["features"]
    if status:
        feats = [f for f in feats if f["properties"].get("status") == status]
    return {"type": "FeatureCollection", "features": feats, "notice": NOTICE}


@router.get("/transects/{transect_id}")
def transect(transect_id: int):
    feat = next(
        (f for f in _geojson()["features"] if f["properties"]["transect_id"] == transect_id),
        None,
    )
    if feat is None:
        raise HTTPException(status_code=404, detail="Unknown transect")
    obs = _obs()
    rows = json.loads(obs[obs.transect_id == transect_id].to_json(orient="records"))
    return {"transect": feat, "observations": rows, "notice": NOTICE}
