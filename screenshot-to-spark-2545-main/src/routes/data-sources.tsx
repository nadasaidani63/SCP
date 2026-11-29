import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Database, FileCheck2, Image, Map } from "lucide-react";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Panel } from "@/components/layout/Panel";
import { ProvenanceBadge, ProvenanceRow } from "@/components/data/ProvenanceBadge";
import { qualityQuery, transectsQuery, watermaskQuery } from "@/lib/api/queries";

export const Route = createFileRoute("/data-sources")({
  head: () => ({ meta: [{ title: "Data Sources — CoastGuard AI" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(qualityQuery),
      context.queryClient.ensureQueryData(transectsQuery),
      context.queryClient.ensureQueryData(watermaskQuery),
    ]),
  component: DataSourcesPage,
});

function DataSourcesPage() {
  const { data: report } = useSuspenseQuery(qualityQuery);
  const { data: transects } = useSuspenseQuery(transectsQuery);
  const { data: mask } = useSuspenseQuery(watermaskQuery);
  return (
    <>
      <PageHeader
        eyebrow="Data provenance · Hammamet"
        title="Sources and quality"
        description="The UI reads the local FastAPI API. These panels describe the supplied historical shoreline analysis and water-mask raster; environmental forcing data is not present."
        actions={<ProvenanceRow kinds={["historical", "satellite"]} tone="dark" />}
      />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Transect geometries" badges={<ProvenanceBadge kind="historical" />}>
            <Map className="size-5 text-primary" />
            <p className="mt-3 text-sm font-semibold">
              {transects.features.length} transects · {report.crs_analysis}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              GeoJSON lines over Hammamet. Each feature includes coverage status and available trend
              fields.
            </p>
          </Panel>
          <Panel title="Historical observations" badges={<ProvenanceBadge kind="historical" />}>
            <FileCheck2 className="size-5 text-primary" />
            <p className="mt-3 text-sm font-semibold">
              {report.transects_with_historical_imagery} transects with usable imagery
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Observed years: {report.years_used.join(", ")}. Measurements are offsets relative to
              the 2023 reference.
            </p>
          </Panel>
          <Panel title="Water-mask raster" badges={<ProvenanceBadge kind="satellite" />}>
            <Image className="size-5 text-primary" />
            <p className="mt-3 text-sm font-semibold">{mask.file}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {mask.observation_date} · {mask.width} × {mask.height} · {mask.crs}.{" "}
              {mask.valid_pixel_count.toLocaleString()} valid pixels; water class{" "}
              {mask.class_counts["1"]?.toLocaleString()}.
            </p>
          </Panel>
        </div>

        <Panel
          className="mt-6"
          title="Processing and quality report"
          badges={<ProvenanceBadge kind="historical" />}
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Method</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{report.method}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Image resolution</dt>
                  <dd className="font-mono">{report.resolution_m} m</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Median offset vs 2023</dt>
                  <dd className="font-mono">{report.method_offset_vs_2023_m.median} m</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Within 30 m of offset</dt>
                  <dd className="font-mono">
                    {report.method_offset_vs_2023_m.share_within_30m_pct}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Trend analyses</dt>
                  <dd className="font-mono">{report.transects_with_trend_analysis}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                {report.method_offset_vs_2023_m.note}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Excluded historical years</h3>
              <ul className="mt-2 space-y-2">
                {Object.entries(report.years_excluded).map(([year, reason]) => (
                  <li key={year} className="flex gap-3 rounded-md bg-muted/50 p-2.5 text-sm">
                    <span className="font-mono">{year}</span>
                    <span className="text-muted-foreground">{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Database className="size-4" />
              No environmental forcing series or validated prediction model
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Wave, wind, and sea-level time series are not included in the backend data. The
              historical results are experimental and do not support predictive claims.
            </p>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {report.conclusion} {report.detection_limit}
          </p>
        </Panel>
      </PageBody>
    </>
  );
}
