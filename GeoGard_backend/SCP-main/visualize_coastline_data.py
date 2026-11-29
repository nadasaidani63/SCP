
import rasterio
import matplotlib.pyplot as plt
from pathlib import Path
import math

# ==========================================
# 1. LOCATE RAW DATA AUTOMATICALLY
# ==========================================

script_folder = Path(__file__).resolve().parent

data_folder = None

for folder in [script_folder, *script_folder.parents]:
    candidate = folder / "raw-data"

    if candidate.is_dir():
        data_folder = candidate
        break

if data_folder is None:
    raise FileNotFoundError(
        "Could not find the raw-data folder!"
    )

print("Data folder:", data_folder)

# ==========================================
# 2. FIND TIFF FILES
# ==========================================

files = sorted(data_folder.glob("*.tif"))

print("Number of images found:", len(files))

if not files:
    raise FileNotFoundError("No TIFF images found!")

# ==========================================
# 3. CREATE IMAGE GRID
# ==========================================

columns = 3
rows = math.ceil(len(files) / columns)

fig, axes = plt.subplots(
    rows,
    columns,
    figsize=(15, 14)
)

axes = axes.flatten()

# ==========================================
# 4. DISPLAY HISTORICAL IMAGES
# ==========================================

for i, file_path in enumerate(files):

    with rasterio.open(file_path) as src:

        image = src.read([1, 2, 3])
        image = image.transpose(1, 2, 0)

        axes[i].imshow(image)

        year = file_path.stem.split("_")[1]

        axes[i].set_title(
            f"Hammamet - {year}",
            fontsize=11
        )

        axes[i].axis("off")

# Hide unused plots
for j in range(len(files), len(axes)):
    axes[j].axis("off")

plt.suptitle(
    "Historical Coastline Images of Hammamet (1985–2015)",
    fontsize=16
)

plt.tight_layout()

# ==========================================
# 5. SAVE AND DISPLAY
# ==========================================

output_file = script_folder / "historical_coastline_preview.png"

plt.savefig(
    output_file,
    dpi=200,
    bbox_inches="tight"
)

print("\nPreview saved at:", output_file)

plt.show()
