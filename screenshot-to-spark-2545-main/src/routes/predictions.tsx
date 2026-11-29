import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, BrainCircuit, CalendarDays, CircleHelp, Ruler } from "lucide-react";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Panel } from "@/components/layout/Panel";
import { ProvenanceBadge, ProvenanceRow } from "@/components/data/ProvenanceBadge";
import { qualityQuery } from "@/lib/api/queries";

export const Route = createFileRoute("/predictions")({
  head: () => ({ meta: [{ title: "Prediction Readiness — CoastGuard AI" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(qualityQuery),
  component: PredictionsPage,
});

function PredictionsPage() {
  const { data: report } = useSuspenseQuery(qualityQuery);
  return (
    <>
      <PageHeader eyebrow="Forecast status · Unavailable" title="No validated forecast" description="This project currently supports retrospective shoreline analysis only. No forecasting model has been trained and independently validated." actions={<ProvenanceRow kinds={["historical"]} tone="dark" />} />
      <PageBody>
        <Panel title="Forecast availability" badges={<ProvenanceBadge kind="historical" />}>
          <div className="flex items-start gap-4 rounded-lg border border-amber-500/25 bg-amber-500/5 p-4"><div className="rounded-lg bg-amber-500/10 p-3 text-amber-600"><AlertTriangle className="size-6" /></div><div><p className="font-semibold">No forecast has been generated</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{report.conclusion}</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Historical trend estimates describe past observations. They have not been validated as forecasts of future shoreline position.</p></div></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border p-4"><BrainCircuit className="size-5 text-primary" /><p className="mt-3 font-mono text-xl">Not trained</p><p className="text-xs text-muted-foreground">There is no trained forecast model.</p></div>
            <div className="rounded-lg border p-4"><CircleHelp className="size-5 text-primary" /><p className="mt-3 font-mono text-xl">Not validated</p><p className="text-xs text-muted-foreground">No independent forecast validation is available.</p></div>
            <div className="rounded-lg border p-4"><CalendarDays className="size-5 text-primary" /><p className="mt-3 font-mono text-xl">{report.years_used.length} dates</p><p className="text-xs text-muted-foreground">Usable historical image years ({report.years_used[0]}–{report.years_used.at(-1)}).</p></div>
            <div className="rounded-lg border p-4"><Ruler className="size-5 text-primary" /><p className="mt-3 font-mono text-xl">{report.resolution_m} m</p><p className="text-xs text-muted-foreground">Source imagery resolution.</p></div>
          </div>
          <p className="mt-5 rounded-md bg-muted/60 p-3 text-sm leading-relaxed text-muted-foreground">{report.detection_limit}. This is the historical analysis’ detection limit, not a forecast error range.</p>
        </Panel>
        <Panel className="mt-6" title="What the historical data contains" subtitle="Retrospective coverage; these counts are not prediction results." badges={<ProvenanceBadge kind="historical" />}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-4"><p className="font-mono text-2xl tabular">{report.transects_total}</p><p className="mt-1 text-sm font-medium">Transects in dataset</p></div>
            <div className="rounded-lg border p-4"><p className="font-mono text-2xl tabular">{report.transects_with_historical_imagery}</p><p className="mt-1 text-sm font-medium">With historical imagery</p></div>
            <div className="rounded-lg border p-4"><p className="font-mono text-2xl tabular">{report.transects_with_trend_analysis}</p><p className="mt-1 text-sm font-medium">With exploratory trend estimates</p></div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">The source analysis is marked “{report.analysis_status}.” “No detectable change” means change was not resolved above the imagery detection limit; it does not establish that the shoreline is stable.</p>
        </Panel>
      </PageBody>
    </>
  );
}
