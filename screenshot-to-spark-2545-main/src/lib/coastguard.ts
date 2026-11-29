import type { TransectStatus } from "./api/types";

export const TRANSECT_STATUS: Record<TransectStatus, { label: string; color: string; description: string }> = {
  no_imagery_coverage: {
    label: "No imagery coverage",
    color: "#64748b",
    description: "No usable historical shoreline imagery was available for this transect.",
  },
  no_detectable_change: {
    label: "No detectable change",
    color: "#14b8a6",
    description: "The analysis did not detect change above its 30 m imagery resolution. This is not evidence of stability.",
  },
  insufficient_dates: {
    label: "Insufficient dates",
    color: "#f59e0b",
    description: "There were too few usable dates to estimate a trend.",
  },
};

export const statusCounts = (statuses: TransectStatus[]) =>
  statuses.reduce<Record<TransectStatus, number>>(
    (counts, status) => {
      counts[status] += 1;
      return counts;
    },
    { no_imagery_coverage: 0, no_detectable_change: 0, insufficient_dates: 0 },
  );
