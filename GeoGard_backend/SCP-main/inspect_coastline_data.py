
from pathlib import Path
import geopandas as gpd
import rasterio

# Find the project root automatically
script_folder = Path(__file__).resolve().parent

repo_root = None

for folder in [script_folder, *script_folder.parents]:
    if (folder / "raw-data").is_dir():
        repo_root = folder
        break

if repo_root is None:
    raise FileNotFoundError("Cannot locate project root")

print("=" * 65)
print("COASTGUARD AI - COMPLETE DATASET INSPECTION")
print("=" * 65)

# ==========================================
# 1. INSPECT FOLDER CONTENTS
# ==========================================

folders = [
    "data",
    "NDWI",
    "Satellite_Bands",
    "Shorelines",
    "raw-data"
]

for name in folders:

    folder = repo_root / name

    print(f"\n\nFOLDER: {name}")

    if not folder.exists():
        print("Folder not found")
        continue

    files = list(folder.rglob("*"))

    for file in files:
        if file.is_file():
            print(" -", file.relative_to(repo_root))


# ==========================================
# 2. INSPECT GEODATABASE
# ==========================================

print("\n\n" + "=" * 65)
print("GEODATABASE INSPECTION")
print("=" * 65)

gdb_files = list(repo_root.rglob("*.gdb"))

for gdb in gdb_files:

    print("\nGEODATABASE:", gdb)

    try:
        layers = gpd.list_layers(gdb)

        print("\nAvailable layers:")
        print(layers)

        for layer_name in layers["name"]:

            print("\nLAYER:", layer_name)

            gdf = gpd.read_file(
                gdb,
                layer=layer_name
            )

            print("Number of features:", len(gdf))
            print("Geometry type:", gdf.geom_type.value_counts().to_dict())
            print("CRS:", gdf.crs)
            print("Columns:", list(gdf.columns))

            print("\nFirst five records:")
            print(gdf.head())

    except Exception as error:
        print("Could not read geodatabase:", error)


# ==========================================
# 3. INSPECT RASTER DATASETS
# ==========================================

print("\n\n" + "=" * 65)
print("RASTER DATA INSPECTION")
print("=" * 65)

raster_extensions = ["*.tif", "*.tiff"]

for folder_name in ["NDWI", "Satellite_Bands", "raw-data"]:

    folder = repo_root / folder_name

    if not folder.exists():
        continue

    print("\nFOLDER:", folder_name)

    raster_files = []

    for extension in raster_extensions:
        raster_files.extend(folder.rglob(extension))

    for file in sorted(raster_files):

        try:
            with rasterio.open(file) as src:

                print("\nFILE:", file.name)
                print("CRS:", src.crs)
                print("Bands:", src.count)
                print("Resolution:", src.res)
                print("Dimensions:", src.width, "x", src.height)
                print("Bounds:", src.bounds)

        except Exception as error:
            print("Error:", error)


print("\n\nINSPECTION FINISHED")
