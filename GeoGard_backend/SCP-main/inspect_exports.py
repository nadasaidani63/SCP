
from pathlib import Path
import geopandas as gpd

DATA = Path(__file__).resolve().parent / "data"
print("\n========== EXPORTED DATASETS ==========")

for file in DATA.rglob("*"):
    if file.suffix.lower() not in [".shp", ".gpkg", ".geojson"]:
        continue

    print(f"\nFILE: {file.name}")

    try:
        gdf = gpd.read_file(file)

        print("Features:", len(gdf))
        print("CRS:", gdf.crs)
        print("Geometry:", gdf.geom_type.value_counts().to_dict())
        print("Columns:", list(gdf.columns))
        print("Bounds:", gdf.total_bounds)

        print("\nFirst records:")
        print(gdf.drop(columns="geometry").head(3))

    except Exception as e:
        print("ERROR:", e)

print("\n========== INSPECTION FINISHED ==========")
