/** Leaflet map — browser only. Always load through CoastalMapLazy. */
import { useEffect, useRef } from "react";
import L from "leaflet";
import { LayersControl, MapContainer, Polyline, Popup, ScaleControl, TileLayer, useMap } from "react-leaflet";
import { ArrowRight } from "lucide-react";
import { boundsOf } from "@/lib/geo";
import { formatCoord } from "@/lib/format";
import { TRANSECT_STATUS } from "@/lib/coastguard";
import type { CoastalTransect } from "@/lib/api/types";
import type { CoastalMapProps } from "./map-types";

const BAY_CENTER: [number, number] = [36.385, 10.605];

function FocusController({
  segments,
  focusRequest,
  refs,
}: {
  segments: CoastalTransect[];
  focusRequest: CoastalMapProps["focusRequest"];
  refs: React.RefObject<Record<string, L.Polyline | null>>;
}) {
  const map = useMap();
  useEffect(() => {
    if (!focusRequest) return;
    const segment = segments.find((item) => item.id === focusRequest.id);
    if (!segment) return;
    map.flyToBounds(L.latLngBounds(boundsOf(segment.coordinates)), { maxZoom: 15, padding: [60, 60], duration: 0.8 });
    const timer = setTimeout(() => refs.current?.[segment.id]?.openPopup(L.latLng(...segment.centroid)), 850);
    return () => clearTimeout(timer);
  }, [focusRequest, segments, map, refs]);
  return null;
}

function TransectPopup({ transect, onOpenDetails }: { transect: CoastalTransect; onOpenDetails?: (id: string) => void }) {
  const status = TRANSECT_STATUS[transect.status];
  return (
    <div className="overflow-hidden rounded-lg font-sans text-foreground">
      <div className="bg-navy px-4 py-3 text-navy-foreground">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] tracking-wider text-turquoise">{transect.name}</span>
          <span className="rounded-full border border-white/25 px-1.5 py-px text-[9px] uppercase tracking-wider" style={{ color: status.color }}>
            Historical analysis
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold">{status.label}</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 px-4 py-3 text-xs">
        <div className="col-span-2">
          <dt className="text-muted-foreground">Transect center</dt>
          <dd className="font-mono">{formatCoord(transect.centroid)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Usable historical dates</dt>
          <dd className="font-mono font-medium">{transect.properties.n_years_observed}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Trend estimate</dt>
          <dd className="font-mono font-medium">
            {transect.properties.slope_m_per_yr == null ? "Not estimated" : `${transect.properties.slope_m_per_yr.toFixed(2)} m/yr`}
          </dd>
        </div>
      </dl>
      {onOpenDetails ? (
        <button type="button" onClick={() => onOpenDetails(transect.id)} className="flex w-full items-center justify-between border-t bg-muted px-4 py-2.5 text-xs font-medium text-primary hover:bg-accent">
          Open transect details <ArrowRight className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export default function CoastalMap({ segments, selectedId, focusRequest, onSelect, onOpenDetails, compact, className }: CoastalMapProps) {
  const refs = useRef<Record<string, L.Polyline | null>>({});
  return (
    <div className={className ?? "h-full w-full"}>
      <MapContainer center={BAY_CENTER} zoom={compact ? 11 : 12} scrollWheelZoom={!compact} className="h-full w-full" zoomControl>
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Satellite imagery">
            <TileLayer attribution="Imagery © Esri, Maxar, Earthstar Geographics" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={18} />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Street map (OpenStreetMap)">
            <TileLayer attribution="© OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          </LayersControl.BaseLayer>
          <LayersControl.Overlay checked name="Historical transects · 1985–2015">
            <>
              {segments.map((transect) => (
                <Polyline key={`halo-${transect.id}`} positions={transect.coordinates} pathOptions={{ weight: selectedId === transect.id ? 11 : 8, color: "#061321", opacity: 0.7, interactive: false }} />
              ))}
              {segments.map((transect) => (
                <Polyline
                  key={transect.id}
                  ref={(line) => { refs.current[transect.id] = line; }}
                  positions={transect.coordinates}
                  pathOptions={{ weight: selectedId === transect.id ? 6 : 4, color: TRANSECT_STATUS[transect.status].color, opacity: 0.95, lineCap: "round" }}
                  eventHandlers={{ click: () => onSelect?.(transect.id) }}
                >
                  <Popup closeButton={false} autoPanPadding={[40, 40]}>
                    <TransectPopup transect={transect} {...(onOpenDetails ? { onOpenDetails } : {})} />
                  </Popup>
                </Polyline>
              ))}
            </>
          </LayersControl.Overlay>
        </LayersControl>
        <ScaleControl position="bottomleft" imperial={false} />
        <FocusController segments={segments} focusRequest={focusRequest} refs={refs} />
      </MapContainer>
    </div>
  );
}
