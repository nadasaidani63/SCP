import { useEffect, useState, type ComponentType } from "react";
import { Satellite } from "lucide-react";
import { CoastlineLocator } from "./CoastlineLocator";
import type { CoastalMapProps } from "./map-types";

type InteractiveMap = ComponentType<CoastalMapProps>;

/**
 * Load Leaflet only in the browser. Keep a real, data-backed transect map visible
 * while the interactive map chunk loads or if that chunk cannot be fetched.
 */
export function CoastalMapLazy(props: CoastalMapProps) {
  const [InteractiveMapComponent, setInteractiveMapComponent] = useState<InteractiveMap | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled) setLoadFailed(true);
    }, 8000);

    import("./CoastalMap")
      .then((module) => {
        if (!cancelled) setInteractiveMapComponent(() => module.default);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, []);

  const { segments, selectedId, onSelect } = props;
  const showFallback = !InteractiveMapComponent;

  return (
    <div className="relative isolate h-full w-full overflow-hidden bg-navy-deep">
      {InteractiveMapComponent ? (
        <InteractiveMapComponent {...props} />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6">
          {segments.length > 0 ? (
            <CoastlineLocator
              segments={segments}
              selectedId={selectedId}
              onSelect={onSelect}
              tone="dark"
              showLabels
              className="h-full min-h-48 w-full"
            />
          ) : (
            <p className="text-sm text-navy-muted">Transect geometry is not available from the API.</p>
          )}
          <p className="flex shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-navy-muted">
            <Satellite className={showFallback && !loadFailed ? "size-3.5 animate-scan text-turquoise" : "size-3.5 text-turquoise"} />
            {loadFailed ? "Showing transect overview; interactive map unavailable" : "Loading interactive coastal map · transect overview shown"}
          </p>
        </div>
      )}
    </div>
  );
}
