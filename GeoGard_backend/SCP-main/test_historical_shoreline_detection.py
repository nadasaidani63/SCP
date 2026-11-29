
from pathlib import Path
import re

import numpy as np
import rasterio
import matplotlib.pyplot as plt
from matplotlib.colors import rgb_to_hsv

ROOT = Path(__file__).resolve().parent

files = sorted(
    ROOT.rglob("Hammamet_*_Coastline.tif"),
    key=lambda p: int(re.search(r"(\d{4})", p.name).group(1))
)

if not files:
    raise FileNotFoundError("No historical coastline TIFF files found.")

fig, axes = plt.subplots(4, 3, figsize=(15, 16))
axes = axes.flatten()

print("\nYEAR | DETECTED YELLOW PIXELS | TOTAL PIXELS")

for ax, path in zip(axes, files):
    year = re.search(r"(\d{4})", path.name).group(1)

    with rasterio.open(path) as src:
        rgb = np.moveaxis(src.read([1, 2, 3]), 0, -1)
        rgb = rgb.astype(np.float32)

    # Normalize each band for visualization and color detection
    low = np.percentile(rgb, 2, axis=(0, 1))
    high = np.percentile(rgb, 98, axis=(0, 1))
    normalized = np.clip((rgb - low) / (high - low + 1e-6), 0, 1)

    hsv = rgb_to_hsv(normalized)

    # Initial yellow-color threshold (to be visually checked)
    mask = (
        (hsv[:, :, 0] >= 0.10) &
        (hsv[:, :, 0] <= 0.19) &
        (hsv[:, :, 1] >= 0.25) &
        (hsv[:, :, 2] >= 0.25)
    )

    count = int(mask.sum())
    print(f"{year} | {count} | {mask.size}")

    ax.imshow(normalized)
    ax.imshow(mask, cmap="autumn", alpha=0.9)
    ax.set_title(f"{year} — {count} pixels")
    ax.axis("off")

for ax in axes[len(files):]:
    ax.axis("off")

plt.tight_layout()

output = ROOT / "historical_detection_preview.png"
plt.savefig(output, dpi=180, bbox_inches="tight")
print(f"\nPreview saved to: {output}")
