import type {
  CoastGuardQualityReport,
  CoastalTransect,
  TransectDetailResponse,
  TransectObservation,
  TransectProperties,
  TransectsResponse,
  WatermaskInfo,
} from "./types";

// Browser requests stay same-origin and are proxied by Vite, which also works
// when the frontend is opened through a remote port-forwarding URL. SSR can
// call the backend directly from the dev server process.
const API_BASE =
  typeof window !== "undefined"
    ? ""
    : (import.meta.env.VITE_COASTGUARD_API_URL || "http://127.0.0.1:8011").replace(/\/$/, "");

async function http<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { headers: { Accept: "application/json" } });
  } catch (error) {
    throw new Error(
      `Cannot reach CoastGuard backend at ${API_BASE}. Start FastAPI first. ${String(error)}`,
    );
  }
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`CoastGuard API ${response.status} for ${path}: ${body}`);
  }
  return (await response.json()) as T;
}

type RawFeature = {
  type: "Feature";
  geometry: { type: "LineString"; coordinates: [number, number][] };
  properties: TransectProperties;
};

type RawFeatureCollection = {
  type: "FeatureCollection";
  features: RawFeature[];
  notice: string;
};

export const api = {
  getHealth: (): Promise<{ status: string; datasets: Record<string, boolean> }> =>
    http("/api/health"),
  getQuality: (): Promise<CoastGuardQualityReport> => http("/coastguard/quality"),
  getObservations: (): Promise<TransectObservation[]> => http("/coastguard/observations"),
  getTransect: (id: string): Promise<TransectDetailResponse> =>
    http(`/coastguard/transects/${encodeURIComponent(id)}`),
  getWatermask: (): Promise<WatermaskInfo> => http("/api/watermask/info"),
  async getTransects(): Promise<TransectsResponse> {
    const collection = await http<RawFeatureCollection>("/coastguard/transects");
    const features: CoastalTransect[] = collection.features.map((feature) => {
      const p = feature.properties;
      const id = String(p.transect_id);
      return {
        id,
        name: `Transect ${id.padStart(3, "0")}`,
        status: p.status,
        properties: p,
        // GeoJSON coordinates are [longitude, latitude]; Leaflet helpers use [latitude, longitude].
        coordinates: feature.geometry.coordinates.map(([longitude, latitude]) => [
          latitude,
          longitude,
        ]),
        centroid: [p.lat, p.lon],
      };
    });
    return { type: "FeatureCollection", features, notice: collection.notice };
  },
};
