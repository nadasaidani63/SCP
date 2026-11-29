
from pathlib import Path
import rasterio
import geopandas as gpd

ROOT = Path(__file__).resolve().parent

print("\n========== RASTER FILES ==========")

rasters = list(ROOT.rglob("*.tif")) + list(ROOT.rglob("*.tiff"))

for path in rasters:
    try:
        with rasterio.open(path) as src:
            print(f"\nFile: {path.name}")
            print(f"Size: {src.width} x {src.height}")
            print(f"Bands: {src.count}")
            print(f"CRS: {src.crs}")
            print(f"Resolution: {src.res}")
            print(f"Bounds: {src.bounds}")
            print(f"NoData: {src.nodata}")
    except Exception as e:
        print(f"\nCould not read {path.name}: {e}")

print("\n========== VECTOR FILES ==========")

vectors = (
    list(ROOT.rglob("*.shp"))
    + list(ROOT.rglob("*.gpkg"))
)

for path in vectors:
    try:
        gdf = gpd.read_file(path)
        print(f"\nFile: {path.name}")
        print(f"Features: {len(gdf)}")
        print(f"Geometry: {gdf.geom_type.value_counts().to_dict()}")
        print(f"CRS: {gdf.crs}")
        print(f"Fields: {list(gdf.columns)}")
        print(f"Bounds: {gdf.total_bounds}")
    except Exception as e:
        print(f"\nCould not read {path.name}: {e}")

print("\n========== INVENTORY COMPLETE ==========")
