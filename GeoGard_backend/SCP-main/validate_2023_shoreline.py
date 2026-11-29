
from pathlib import Path
import geopandas as gpd
import rasterio
import numpy as np
import matplotlib.pyplot as plt

from matplotlib.colors import ListedColormap
from matplotlib.lines import Line2D

# Locate project
script_folder = Path(__file__).resolve().parent

for folder in [script_folder, *script_folder.parents]:
    if (folder / "NDWI").is_dir() and (folder / "Shorelines").is_dir():
        root = folder
        break
else:
    raise FileNotFoundError("Project folders not found")

gpkg = root / "Shorelines" / "Shoreline_Hammamet_2023-08-18.gpkg"
mask_file = root / "NDWI" / "WaterMask_Cleaned_2023-08-18.tif"

# Read shoreline
shoreline = gpd.read_file(gpkg)

# Read mask
with rasterio.open(mask_file) as src:
    mask = src.read(1)
    bounds = src.bounds
    raster_crs = src.crs
    nodata = src.nodata
    transform = src.transform

    print("Raster tags:", src.tags())
    print("Band tags:", src.tags(1))
    print("NoData:", nodata)
    print("CRS:", raster_crs)
    print("Pixel size:", src.res)

# Align CRS
shoreline = shoreline.to_crs(raster_crs)

# Mask NoData and unexpected values
valid = np.isin(mask, [0, 1])
display_mask = np.ma.masked_where(~valid, mask)

# Distinct categorical colors
cmap = ListedColormap(["#e8d39a", "#1677b8"])
cmap.set_bad("white", alpha=0)

fig, ax = plt.subplots(figsize=(12, 9))

ax.imshow(
    display_mask,
    extent=[
        bounds.left, bounds.right,
        bounds.bottom, bounds.top
    ],
    origin="upper",
    cmap=cmap,
    vmin=0,
    vmax=1,
    interpolation="nearest"
)

shoreline.plot(
    ax=ax,
    color="red",
    linewidth=1.5
)

legend_items = [
    Line2D([0], [0], color="#e8d39a", lw=8, label="Class 0"),
    Line2D([0], [0], color="#1677b8", lw=8, label="Class 1"),
    Line2D([0], [0], color="red", lw=2, label="2023 shoreline")
]

ax.legend(handles=legend_items)
ax.set_title("Hammamet 2023 - Categorical Water Mask and Shoreline")
ax.set_xlabel("Easting (m)")
ax.set_ylabel("Northing (m)")
ax.set_aspect("equal")

plt.tight_layout()

output = root / "shoreline_2023_categorical_validation.png"
plt.savefig(output, dpi=200)
plt.show()

# Sample raster along shoreline
print("\nSHORELINE MASK SAMPLING")

with rasterio.open(mask_file) as src:

    line = shoreline.geometry.union_all()
    distances = np.linspace(0, line.length, 200)

    points = [line.interpolate(d) for d in distances]

    samples = list(
        src.sample([(p.x, p.y) for p in points])
    )

    values, counts = np.unique(
        np.array(samples).flatten(),
        return_counts=True
    )

    print("Raster values along shoreline:")
    print(dict(zip(values.tolist(), counts.tolist())))

print("\nSaved:", output)
