import { queryOptions } from "@tanstack/react-query";
import { api } from "./client";

export const qualityQuery = queryOptions({
  queryKey: ["coastguard", "quality"],
  queryFn: api.getQuality,
  staleTime: 5 * 60_000,
});

export const backendHealthQuery = queryOptions({
  queryKey: ["coastguard", "health"],
  queryFn: api.getHealth,
  staleTime: 15_000,
  refetchInterval: 30_000,
  retry: 1,
});

export const transectsQuery = queryOptions({
  queryKey: ["coastguard", "transects"],
  queryFn: api.getTransects,
  staleTime: 5 * 60_000,
});

export const observationsQuery = queryOptions({
  queryKey: ["coastguard", "observations"],
  queryFn: api.getObservations,
  staleTime: 5 * 60_000,
});

export const transectQuery = (id: string) =>
  queryOptions({
    queryKey: ["coastguard", "transect", id],
    queryFn: () => api.getTransect(id),
    staleTime: 5 * 60_000,
  });

export const watermaskQuery = queryOptions({
  queryKey: ["coastguard", "watermask"],
  queryFn: api.getWatermask,
  staleTime: 5 * 60_000,
});
