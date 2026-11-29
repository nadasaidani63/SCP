import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, CalendarClock, MapPinned, Ruler } from "lucide-react";
import { useMemo, useState } from "react";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Panel } from "@/components/layout/Panel";
import { ProvenanceBadge, ProvenanceRow } from "@/components/data/ProvenanceBadge";
import { CoastalMapLazy } from "@/components/map/CoastalMapLazy";
import { SegmentDetailsSheet } from "@/components/segment/SegmentDetailsSheet";
import { qualityQuery, transectsQuery } from "@/lib/api/queries";
import { TRANSECT_STATUS, statusCounts } from "@/lib/coastguard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CoastGuard AI — Hammamet Transect Monitoring" },
      { name: "description", content: "Experimental historical shoreline transect analysis for Hammamet, Tunisia, based on available 30 m imagery." },
    ],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(qualityQuery),
    context.queryClient.ensureQueryData(transectsQuery),
  ]),
  component: Overview,
});

function Overview() {
  const { data: report } = useSuspenseQuery(qualityQuery);
  const { data } = useSuspenseQuery(transectsQuery);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const counts = useMemo(() => statusCounts(data.features.map((feature) => feature.status)), [data.features]);
  const observations = report.years_used.join(", ");
  const selected = data.features.find((feature) => feature.id === detailsId) ?? null;
  const kpis = [
    { icon: MapPinned, value: String(data.features.length), label: "Transects mapped", note: "Observed analysis lines" },
    { icon: Activity, value: String(report.transects_with_trend_analysis), label: "Trend analyses", note: "Eligible historical records" },
    { icon: Ruler, value: `${report.resolution_m} m`, label: "Imagery resolution", note: "Detection limit constrains results" },
    { icon: CalendarClock, value: `${report.years_used[0]}–${report.years_used.at(-1)}`, label: "Historical years", note: `${report.years_used.length} usable image dates` },
  ];

  return (
    <>
      <PageHeader eyebrow="Hammamet · Tunisia · Historical transect analysis" title={<>CoastGuard <span className="text-ocean-gradient">observations</span></>} description="Historical shoreline measurements and data-quality findings from the local survey. No validated prediction is available." actions={<ProvenanceRow kinds={["historical", "satellite"]} tone="dark" />} />
      <PageBody>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((item) => <div key={item.label} className="rounded-xl border bg-card p-4 shadow-card">
            <div className="flex items-center justify-between"><item.icon className="size-5 text-primary" aria-hidden /><ProvenanceBadge kind="historical" /></div>
            <p className="mt-3 font-mono text-2xl font-semibold tabular">{item.value}</p><p className="text-sm font-medium">{item.label}</p><p className="text-xs text-muted-foreground">{item.note}</p>
          </div>)}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Panel title="Hammamet Bay transect map" subtitle={`${data.features.length} measured lines · color shows historical data coverage, not erosion`} className="lg:col-span-2" bodyClassName="p-0">
            <div className="h-[480px] overflow-hidden rounded-b-xl"><CoastalMapLazy segments={data.features} compact onOpenDetails={setDetailsId} /></div>
          </Panel>
          <Panel title="Data coverage" subtitle="Status assigned by the 1985–2015 quality analysis" badges={<ProvenanceBadge kind="historical" />}>
            <ul className="space-y-4">
              {(Object.keys(TRANSECT_STATUS) as (keyof typeof TRANSECT_STATUS)[]).map((status) => <li key={status}>
                <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-sm font-medium"><span className="size-2.5 rounded-full" style={{ background: TRANSECT_STATUS[status].color }} />{TRANSECT_STATUS[status].label}</span><span className="font-mono text-sm">{counts[status]}</span></div>
                <p className="mt-1 pl-4 text-xs leading-relaxed text-muted-foreground">{TRANSECT_STATUS[status].description}</p>
              </li>)}
            </ul>
            <div className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground"><p><strong className="text-foreground">Years used:</strong> {observations}</p><p className="mt-2">{report.conclusion}</p></div>
          </Panel>
        </div>
        <Panel className="mt-6" title="Analysis limits" badges={<ProvenanceRow kinds={["historical", "satellite"]} />}>
          <p className="text-sm leading-relaxed text-muted-foreground">{report.method} The reported median offset from the 2023 reference is {report.method_offset_vs_2023_m.median} m; this consistent offset is attributed to method and resolution differences, not erosion. {report.detection_limit} No predictive model is connected.</p>
        </Panel>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { to: "/map" as const, title: "Transect map", text: "Inspect all mapped transects and open individual records." },
            { to: "/analytics" as const, title: "Historical analysis", text: "Review measured offsets and trend-analysis coverage." },
            { to: "/data-sources" as const, title: "Data sources", text: "Review the source files and processing quality report." },
          ].map((item) => <Link key={item.to} to={item.to} className="rounded-xl border bg-card p-4 shadow-card transition-shadow hover:shadow-elevated"><p className="font-display text-sm font-semibold">{item.title} <span className="text-primary">→</span></p><p className="mt-1 text-xs text-muted-foreground">{item.text}</p></Link>)}
        </div>
      </PageBody>
      <SegmentDetailsSheet segment={selected} onClose={() => setDetailsId(null)} />
    </>
  );
}
