import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Database, Ruler, Satellite, ShieldAlert } from "lucide-react";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Panel } from "@/components/layout/Panel";
import { ProvenanceBadge } from "@/components/data/ProvenanceBadge";
import { qualityQuery } from "@/lib/api/queries";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About CoastGuard AI — Data and Method" },
      { name: "description", content: "The local data and limitations behind the Hammamet historical transect analysis." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(qualityQuery),
  component: AboutPage,
});

function AboutPage() {
  const { data } = useSuspenseQuery(qualityQuery);
  return (
    <>
      <PageHeader eyebrow="About the project" title="Historical shoreline evidence for Hammamet" description="CoastGuard AI serves the supplied transect geometries, historical offset measurements, and data-quality report through a local FastAPI backend." actions={<ProvenanceBadge kind="historical" tone="dark" />} />
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel title="The current analysis" className="lg:col-span-2">
            <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              <p>The backend contains {data.transects_total} transects for {data.region}. {data.transects_with_historical_imagery} transects have usable historical imagery from selected dates between {data.years_used[0]} and {data.years_used.at(-1)}.</p>
              <p>{data.method}</p>
              <p>{data.conclusion}</p>
            </div>
          </Panel>
          <Panel title="Data facts" badges={<ProvenanceBadge kind="historical" />}>
            <dl className="grid grid-cols-2 gap-4">
              {[
                [String(data.transects_total), "transects"],
                [`${data.resolution_m} m`, "image resolution"],
                [String(data.transects_with_trend_analysis), "trend analyses"],
                [data.crs_analysis, "analysis CRS"],
              ].map(([value, label]) => <div key={label}><dt className="font-mono text-lg font-semibold">{value}</dt><dd className="text-xs text-muted-foreground">{label}</dd></div>)}
            </dl>
          </Panel>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <Panel title="Historical measurements"><Database className="size-5 text-primary" /><p className="mt-3 text-sm text-muted-foreground">Validated transect observations and trend estimates are labelled historical and remain separate from predictions.</p></Panel>
          <Panel title="Satellite data"><Satellite className="size-5 text-primary" /><p className="mt-3 text-sm text-muted-foreground">The analysis uses 30 m imagery-derived shoreline detections. Resolution and method differences limit what can be inferred.</p></Panel>
          <Panel title="Interpretation limits"><ShieldAlert className="size-5 text-amber-600" /><p className="mt-3 text-sm text-muted-foreground">“No detectable change” means the analysis did not resolve change above its detection limit. It does not prove shoreline stability.</p></Panel>
        </div>

        <Panel className="mt-6" title="No forecast is provided">
          <div className="flex items-start gap-3"><Ruler className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-medium">The supplied data does not support validated prediction.</p><p className="mt-1 text-sm text-muted-foreground">{data.detection_limit} Environmental forcing time series and a trained, independently validated prediction model are not available.</p><Link to="/predictions" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">Review model readiness <ArrowRight className="size-4" /></Link></div></div>
        </Panel>
      </PageBody>
    </>
  );
}
