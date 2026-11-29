
from pathlib import Path
import re

import rasterio
import geopandas as gpd
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parent
GPKG = ROOT / "historical_shorelines_extracted.gpkg"
OUTPUT = ROOT / "shoreline_validation_preview.png"

shorelines = gpd.read_file(GPKG)

years = sorted(shorelines["year"].unique())

fig, axes = plt.subplots(4, 3, figsize=(18, 20))
axes = axes.flatten()

for ax, year in zip(axes, years):
    matches = list(ROOT.rglob(f"Hammamet_{year}_Coastline.tif"))

    if not matches:
        ax.set_title(f"{year} — image not found")
        ax.axis("off")
        continue

    path = matches[0]

    with rasterio.open(path) as src:
        rgb = np.moveaxis(src.read([1, 2, 3]), 0, -1).astype(float)
        low = np.percentile(rgb, 2, axis=(0, 1))
        high = np.percentile(rgb, 98, axis=(0, 1))
        rgb = np.clip((rgb - low) / (high - low + 1e-6), 0, 1)

        bounds = src.bounds
        extent = [bounds.left, bounds.right, bounds.bottom, bounds.top]

    ax.imshow(rgb, extent=extent, origin="upper")

    year_lines = shorelines[shorelines["year"] == year]
    year_lines.plot(ax=ax, color="red", linewidth=0.8)

    ax.set_title(f"{year} — {len(year_lines)} extracted features")
    ax.set_aspect("equal")
    ax.tick_params(labelsize=6)

for ax in axes[len(years):]:
    ax.axis("off")

plt.tight_layout()
plt.savefig(OUTPUT, dpi=180, bbox_inches="tight")

print(f"Validation image saved: {OUTPUT}")
print("\nExtracted line lengths by year (metres):")

shorelines["length_m"] = shorelines.geometry.length

print(
    shorelines.groupby("year")["length_m"]
    .agg(["count", "sum", "max"])
    .round(2)
)
