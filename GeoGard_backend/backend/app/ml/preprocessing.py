"""Inspect historical shoreline fragments and export a geometry inventory.

The inventory is a preprocessing artifact, not a model training table: the
source data has no stable segment identifiers or matched measurements across
observation years.
"""

from __future__ import annotations

from pathlib import Path

import geopandas as gpd
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"
OUTPUT_DIR = BASE_DIR / "app" / "ml" / "outputs"
HISTORICAL_FILE = DATA_DIR / "historical_shorelines_extracted.gpkg"
CURRENT_FILE = DATA_DIR / "Shoreline_Hammamet_2023-08-18.gpkg"
OUTPUT_FILE = OUTPUT_DIR / "historical_geometry_inventory.csv"


def load_data() -> tuple[gpd.GeoDataFrame, gpd.GeoDataFrame]:
    """Read the historical and current shoreline layers and verify their CRS."""
    for path in (HISTORICAL_FILE, CURRENT_FILE):
        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {path}")

    historical = gpd.read_file(HISTORICAL_FILE)
    current = gpd.read_file(CURRENT_FILE)
    if historical.crs is None or current.crs is None:
        raise ValueError("A shoreline dataset has no CRS.")
    return historical, current


def inspect_data(historical: gpd.GeoDataFrame, current: gpd.GeoDataFrame) -> None:
    """Print a compact inspection of both shoreline layers."""
    print("\n--- HISTORICAL DATA ---")
    print("Features:", len(historical))
    print("CRS:", historical.crs)
    print("Columns:", historical.columns.tolist())
    print("Geometry types:")
    print(historical.geometry.geom_type.value_counts().to_string())
    print("\nSample:")
    print(historical.head(5).to_string())

    print("\n--- CURRENT DATA ---")
    print("Features:", len(current))
    print("CRS:", current.crs)
    print("Columns:", current.columns.tolist())
    print("Geometry types:")
    print(current.geometry.geom_type.value_counts().to_string())


def build_inventory(historical: gpd.GeoDataFrame) -> pd.DataFrame:
    """Export source attributes plus per-feature geometry diagnostics."""
    if historical.crs is None:
        raise ValueError("Historical shoreline dataset has no CRS.")

    inventory = historical.drop(columns=historical.geometry.name).copy()
    geometries = historical.geometry
    inventory.insert(0, "feature_id", range(1, len(historical) + 1))
    inventory["geometry_type"] = geometries.geom_type
    inventory["geometry_length_crs_units"] = geometries.length
    inventory["crs"] = historical.crs.to_string()

    # Keep coordinate bounds explicit for QA. These values remain in the
    # dataset's native CRS, EPSG:32632, whose coordinate units are metres.
    bounds = geometries.bounds
    inventory["min_x"] = bounds["minx"]
    inventory["min_y"] = bounds["miny"]
    inventory["max_x"] = bounds["maxx"]
    inventory["max_y"] = bounds["maxy"]
    return inventory


def main() -> None:
    historical, current = load_data()
    inspect_data(historical, current)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    inventory = build_inventory(historical)
    inventory.to_csv(OUTPUT_FILE, index=False)
    print(f"\nGeometry inventory saved: {OUTPUT_FILE}")
    print("Inventory rows:", len(inventory))
    print(
        "Notice: this is a geometry inventory, not a validated training dataset; "
        "historical fragments are not matched by stable coastal segment."
    )


if __name__ == "__main__":
    main()
