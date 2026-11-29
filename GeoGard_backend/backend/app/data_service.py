"""Load and summarize the CoastGuard GIS datasets."""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import pyproj

# Prefer the PROJ database bundled with this environment over a machine-wide
# PROJ_LIB setting (for example, one installed by PostgreSQL/PostGIS).
PROJ_DATA_DIR = pyproj.datadir.get_data_dir()
os.environ["PROJ_LIB"] = PROJ_DATA_DIR
os.environ["PROJ_DATA"] = PROJ_DATA_DIR
pyproj.datadir.set_data_dir(PROJ_DATA_DIR)

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
CURRENT_FILE = DATA_DIR / "Shoreline_Hammamet_2023-08-18.gpkg"
HISTORICAL_FILE = DATA_DIR / "historical_shorelines_extracted.gpkg"
CSV_FILE = DATA_DIR / "coastguard_initial_dataset.csv"
WATERMASK_FILE = DATA_DIR / "WaterMask_Cleaned_2023-08-18.tif"


def check_file(path: Path) -> Path:
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path.name}")
    return path


@lru_cache(maxsize=2)
def load_shoreline(path_string: str) -> gpd.GeoDataFrame:
    path = check_file(Path(path_string))
    gdf = gpd.read_file(path)
    if gdf.crs is None:
        raise ValueError(f"{path.name} has no coordinate reference system")
    # GeoJSON coordinates are longitude/latitude (WGS 84).
    gdf = gdf.to_crs(epsg=4326)
    # Make null attributes JSON-safe, while retaining geometry for GeoJSON.
    for column in gdf.columns:
        if column != gdf.geometry.name:
            gdf[column] = gdf[column].astype(object).where(pd.notna(gdf[column]), None)
    return gdf


def shoreline_geojson(
    path: Path, provenance: str, observation_date: str | None = None
) -> dict[str, Any]:
    gdf = load_shoreline(str(path))
    features = json.loads(gdf.to_json(drop_id=True))["features"]
    for index, feature in enumerate(features):
        feature_date = observation_date
        if feature_date is None and feature["properties"].get("year") is not None:
            feature_date = str(feature["properties"]["year"])
        feature["properties"].update(
            {
                "feature_id": index + 1,
                "observation_date": feature_date,
                "provenance": provenance,
            }
        )
    return {"type": "FeatureCollection", "features": features}


@lru_cache(maxsize=1)
def load_summary_csv() -> pd.DataFrame:
    check_file(CSV_FILE)
    return pd.read_csv(CSV_FILE)


def dashboard_summary() -> dict[str, Any]:
    current = gpd.read_file(check_file(CURRENT_FILE))
    historical = gpd.read_file(check_file(HISTORICAL_FILE))
    summary = load_summary_csv()
    years = sorted(int(year) for year in historical["year"].dropna().unique())
    current_length_m = float(current.geometry.length.sum())
    return {
        "study_area": "Hammamet, Tunisia",
        "generated_at": "2023-08-18",
        "provenance": {
            "current_shoreline": "satellite",
            "historical_shorelines": "historical",
            "prediction": "experimental",
        },
        "current_shoreline": {
            "observation_date": "2023-08-18",
            "feature_count": int(len(current)),
            "length_km": round(current_length_m / 1000, 3),
        },
        "historical_shorelines": {
            "feature_count": int(len(historical)),
            "year_range": [years[0], years[-1]] if years else None,
            "years": years,
        },
        "dataset_indicators": summary.astype(object)
        .where(pd.notna(summary), None)
        .to_dict(orient="records"),
        "notice": "Historical and satellite observations are separate from experimental predictions. No scientifically validated prediction model is connected.",
    }


def watermask_info() -> dict[str, Any]:
    path = check_file(WATERMASK_FILE)
    with rasterio.open(path) as raster:
        band = raster.read(1, masked=True)
        values = band.data
        # This mask contains a signed-int sentinel converted to float outside
        # its declared nodata value; the actual classes are 0 and 1.
        valid_mask = (
            ~np.ma.getmaskarray(band)
            & np.isfinite(values)
            & (values >= 0)
            & (values <= 1)
        )
        valid = values[valid_mask]
        class_counts = {
            str(int(value)): int((valid == value).sum())
            for value in np.unique(valid)
        }
        bounds = raster.bounds
        return {
            "file": path.name,
            "observation_date": "2023-08-18",
            "crs": raster.crs.to_string() if raster.crs else None,
            "width": raster.width,
            "height": raster.height,
            "band_count": raster.count,
            "dtype": raster.dtypes[0],
            "nodata": raster.nodata,
            "bounds": {
                "left": bounds.left,
                "bottom": bounds.bottom,
                "right": bounds.right,
                "top": bounds.top,
            },
            "valid_pixel_count": int(valid.size),
            "invalid_pixel_count": int(values.size - valid.size),
            "class_counts": class_counts,
            "water_pixel_fraction": float((valid == 1).mean()) if valid.size else None,
            "value_min": float(valid.min()) if valid.size else None,
            "value_max": float(valid.max()) if valid.size else None,
            "value_mean": float(valid.mean()) if valid.size else None,
            "provenance": "satellite",
            "notice": "Raster metadata and value range only; this endpoint does not serve raster pixels or classify shoreline change.",
        }

