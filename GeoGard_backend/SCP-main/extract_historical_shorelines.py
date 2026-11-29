
from pathlib import Path
import re

import cv2
import numpy as np
import rasterio
import geopandas as gpd
from shapely.geometry import LineString
from scipy import ndimage

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "historical_shorelines_extracted.gpkg"

files = sorted(
    ROOT.rglob("Hammamet_*_Coastline.tif"),
    key=lambda p: int(re.search(r"(\d{4})", p.name).group(1))
)

features = []

for path in files:
    year = int(re.search(r"(\d{4})", path.name).group(1))

    with rasterio.open(path) as src:
        rgb = np.moveaxis(src.read([1, 2, 3]), 0, -1).astype(np.float32)
        transform = src.transform
        crs = src.crs

    low = np.percentile(rgb, 2, axis=(0, 1))
    high = np.percentile(rgb, 98, axis=(0, 1))
    image = np.clip((rgb - low) / (high - low + 1e-6), 0, 1)
    image8 = (image * 255).astype(np.uint8)

    hsv = cv2.cvtColor(image8, cv2.COLOR_RGB2HSV)

    # Yellow annotation detection
    mask = (
        (hsv[:, :, 0] >= 18) &
        (hsv[:, :, 0] <= 45) &
        (hsv[:, :, 1] >= 65) &
        (hsv[:, :, 2] >= 65)
    ).astype(np.uint8)

    # Connect small gaps in the annotated traces
    kernel = np.ones((3, 3), np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

    # Remove very small connected components
    labels, count = ndimage.label(mask)
    sizes = np.bincount(labels.ravel())
    keep = sizes >= 5
    keep[0] = False
    mask = keep[labels].astype(np.uint8)

    # Convert detected components into geographic line contours
    contours, _ = cv2.findContours(
        mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE
    )

    accepted = 0

    for contour in contours:
        if len(contour) < 5:
            continue

        points = []
        for point in contour[:, 0, :]:
            col, row = int(point[0]), int(point[1])
            x, y = rasterio.transform.xy(transform, row, col)
            points.append((x, y))

        if len(points) >= 5:
            line = LineString(points)
            if line.length > 0:
                features.append({
                    "year": year,
                    "source": path.name,
                    "pixel_points": len(points),
                    "geometry": line
                })
                accepted += 1

    print(f"{year}: {accepted} line features extracted")

if not features:
    raise RuntimeError(
        "No shoreline lines extracted. The color threshold needs adjustment."
    )

gdf = gpd.GeoDataFrame(features, geometry="geometry", crs=crs)

if OUTPUT.exists():
    OUTPUT.unlink()

gdf.to_file(OUTPUT, driver="GPKG")

print("\n========== EXTRACTION SUMMARY ==========")
print(gdf.groupby("year").size())
print(f"\nSaved: {OUTPUT}")
print(f"Total line features: {len(gdf)}")
print("IMPORTANT: These are preliminary annotation contours, not validated shorelines.")
