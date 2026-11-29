
import rasterio
import numpy as np
import matplotlib.pyplot as plt

from pathlib import Path
from scipy import ndimage

# ==========================================
# 1. LOCATE DATA
# ==========================================

script_folder = Path(__file__).resolve().parent

for folder in [script_folder, *script_folder.parents]:
    candidate = folder / "raw-data"
    if candidate.is_dir():
        data_folder = candidate
        break
else:
    raise FileNotFoundError("raw-data folder not found")

output_folder = script_folder / "shoreline_diagnostics"
output_folder.mkdir(exist_ok=True)

files = sorted(data_folder.glob("*.tif"))

print("Images found:", len(files))

# ==========================================
# 2. PROCESS EACH IMAGE
# ==========================================

for file_path in files:

    year = file_path.stem.split("_")[1]

    with rasterio.open(file_path) as src:

        image = src.read([1, 2, 3])
        image = np.transpose(image, (1, 2, 0))

    red = image[:, :, 0]
    green = image[:, :, 1]
    blue = image[:, :, 2]

    # Detect yellow annotations
    yellow_mask = (
        (red > 150) &
        (green > 120) &
        (blue < 130) &
        (red > blue * 1.3) &
        (green > blue * 1.2)
    )

    # Remove small isolated detections
    labels, number = ndimage.label(yellow_mask)
    sizes = np.bincount(labels.ravel())

    clean_mask = np.zeros_like(yellow_mask)

    for label_id in range(1, number + 1):
        if sizes[label_id] >= 3:
            clean_mask[labels == label_id] = True

    # ======================================
    # 3. CREATE DIAGNOSTIC FIGURE
    # ======================================

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))

    axes[0].imshow(image)
    axes[0].set_title(f"Original - {year}")

    axes[1].imshow(yellow_mask, cmap="gray")
    axes[1].set_title("Detected yellow pixels")

    axes[2].imshow(image)
    axes[2].imshow(
        clean_mask,
        cmap="autumn",
        alpha=0.8
    )
    axes[2].set_title("Filtered detections")

    for ax in axes:
        ax.axis("off")

    plt.tight_layout()

    output_file = output_folder / f"diagnostic_{year}.png"

    plt.savefig(output_file, dpi=150)
    plt.close()

    print(f"Processed {year}: {clean_mask.sum()} pixels detected")

print("\nDIAGNOSTICS COMPLETED")
print("Results saved in:", output_folder)