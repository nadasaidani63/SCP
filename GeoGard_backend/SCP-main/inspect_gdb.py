
from pathlib import Path
import geopandas as gpd

script_folder = Path(__file__).resolve().parent

# Find the GDB
gdb_files = list(script_folder.parents[0].rglob("Tunisia_shoreline_change_2020.gdb"))

if not gdb_files:
    raise FileNotFoundError("Tunisia_shoreline_change_2020.gdb not found")

gdb = gdb_files[0]

print("GEODATABASE:", gdb)

try:
    layers = gpd.list_layers(gdb)

    print("\nAVAILABLE LAYERS:")
    print(layers.to_string(index=False))

    for layer_name in layers["name"]:

        print("\n" + "=" * 55)
        print("LAYER:", layer_name)

        try:
            data = gpd.read_file(gdb, layer=layer_name)

            print("Features:", len(data))
            print("CRS:", data.crs)
            print("Geometry:", data.geom_type.value_counts().to_dict())
            print("Columns:", list(data.columns))
            print("\nSample records:")
            print(data.head(3).to_string())

        except Exception as error:
            print("Could not read layer:", error)

except Exception as error:
    print("GDB inspection failed:", error)
