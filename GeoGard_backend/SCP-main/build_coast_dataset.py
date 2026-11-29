
from pathlib import Path
import geopandas as gpd
import pandas as pd

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
SHORELINES = ROOT / "Shorelines"

output = []

# 1. Load exported historical change data
for file in DATA.glob("*.shp"):
    gdf = gpd.read_file(file)

    for _, row in gdf.iterrows():
        output.append({
            "source": file.name,
            "year": 2020,
            "shoreline_count": row.get("ShrCount"),
            "erosion_rate": row.get("LRR"),
            "regression_r2": row.get("LR2"),
            "standard_error": row.get("LSE"),
            "confidence_interval": row.get("LCI95"),
            "geometry_length_m": row.geometry.length
        })

# 2. Load 2023 shoreline
for file in SHORELINES.glob("*.gpkg"):
    gdf = gpd.read_file(file)

    for _, row in gdf.iterrows():
        output.append({
            "source": file.name,
            "year": 2023,
            "shoreline_count": None,
            "erosion_rate": None,
            "regression_r2": None,
            "standard_error": None,
            "confidence_interval": None,
            "geometry_length_m": row.geometry.length
        })

df = pd.DataFrame(output)

result = ROOT / "coastguard_initial_dataset.csv"
df.to_csv(result, index=False)

print(df.to_string(index=False))
print("\nSaved:", result)
