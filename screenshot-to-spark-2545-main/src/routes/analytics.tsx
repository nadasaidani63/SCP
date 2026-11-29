import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, CalendarClock, ChartNoAxesCombined } from "lucide-react";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { Panel } from "@/components/layout/Panel";
import { ProvenanceBadge, ProvenanceRow } from "@/components/data/ProvenanceBadge";
import { qualityQuery, observationsQuery, transectsQuery } from "@/lib/api/queries";
import { TRANSECT_STATUS, statusCounts } from "@/lib/coastguard";

export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Historical Transect Analysis — CoastGuard AI" }] }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(qualityQuery),
    context.queryClient.ensureQueryData(transectsQuery),
    context.queryClient.ensureQueryData(observationsQuery),
  ]),
  component: AnalyticsPage,
});

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function AnalyticsPage() {
  const { data: report } = useSuspenseQuery(qualityQuery);
  const { data: transects } = useSuspenseQuery(transectsQuery);
  const { data: observations } = useSuspenseQuery(observationsQuery);
  const coveredIds = useMemo(() => [...new Set(observations.map((row) => row.transect_id))].sort((a, b) => a - b), [observations]);
  const [selectedId, setSelectedId] = useState<number>(coveredIds[0] ?? 0);
  const selectedRows = observations.filter((row) => row.transect_id === selectedId).sort((a, b) => a.year - b.year);
  const annualMedian = useMemo(() => report.years_used.map((year) => ({
    year,
    medianOffset: median(observations.filter((row) => row.year === year).map((row) => row.offset_m_vs_2023)),
    transects: observations.filter((row) => row.year === year).length,
  })), [report.years_used, observations]);
  const counts = statusCounts(transects.features.map((feature) => feature.status));
  const trends = transects.features.filter((feature) => feature.properties.slope_m_per_yr != null);

  return (
    <>
      <PageHeader eyebrow={`Hammamet · ${report.years_used[0]}–${report.years_used.at(-1)} imagery`} title="Historical transect analysis" description="Measured historical offsets and the per-transect trend estimates from the source analysis. Detection is constrained by 30 m imagery resolution." actions={<ProvenanceRow kinds={["historical", "satellite"]} tone="dark" />} />
      <PageBody>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Activity, value: `${counts.no_detectable_change}`, label: "No detectable change", note: "Not evidence of stability" },
            { icon: ChartNoAxesCombined, value: `${trends.length}`, label: "Trend estimates", note: "Exploratory OLS / Theil–Sen results" },
            { icon: CalendarClock, value: `${observations.length}`, label: "Historical observations", note: `${coveredIds.length} transects with usable imagery` },
          ].map((item) => <div key={item.label} className="rounded-xl border bg-card p-4 shadow-card"><div className="flex items-center justify-between"><item.icon className="size-5 text-primary" /><ProvenanceBadge kind="historical" /></div><p className="mt-3 font-mono text-2xl font-semibold">{item.value}</p><p className="text-sm font-medium">{item.label}</p><p className="text-xs text-muted-foreground">{item.note}</p></div>)}
        </div>

        <Panel className="mt-6" title="Regional median measured offset" subtitle="Median of available transect measurements in each historical image year" badges={<ProvenanceBadge kind="historical" />}>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%"><LineChart data={annualMedian} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" /><XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} allowDecimals={false} /><YAxis unit=" m" width={60} /><ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.5} /><Tooltip labelFormatter={(year) => `Year ${year}`} formatter={(value, name) => [value == null ? "No measurement" : `${Number(value).toFixed(1)} m`, name === "medianOffset" ? "Median offset vs 2023" : String(name)]} /><Line dataKey="medianOffset" name="Median offset vs 2023" stroke="var(--prov-historical)" strokeWidth={2.5} dot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">The source report identifies a near-constant offset attributable to method and resolution differences. Do not interpret this series as a regional erosion trend.</p>
        </Panel>

        <Panel className="mt-6" title="Individual transect observations" subtitle="Raw validated measurements for transects with imagery coverage" badges={<ProvenanceBadge kind="historical" />} actions={<label className="flex items-center gap-2 text-xs">Transect<select className="rounded-md border bg-background px-2 py-1 font-mono" value={selectedId} onChange={(event) => setSelectedId(Number(event.target.value))}>{coveredIds.map((id) => <option key={id} value={id}>T-{String(id).padStart(3, "0")}</option>)}</select></label>}>
          {selectedRows.length ? <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={selectedRows} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}><CartesianGrid strokeDasharray="3 4" stroke="var(--border)" /><XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} allowDecimals={false} /><YAxis unit=" m" width={56} /><ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.5} /><Tooltip labelFormatter={(year) => `Year ${year}`} formatter={(value) => [`${Number(value).toFixed(1)} m`, "Offset vs 2023"]} /><Line dataKey="offset_m_vs_2023" name="Measured offset" stroke="var(--prov-historical)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} /></LineChart></ResponsiveContainer></div> : <p className="text-sm text-muted-foreground">No observations are available for this transect.</p>}
          <div className="mt-4 overflow-x-auto rounded-md border"><table className="w-full text-left text-xs"><thead className="bg-muted"><tr><th className="px-3 py-2">Transect</th><th className="px-3 py-2">Year</th><th className="px-3 py-2">Offset (m)</th><th className="px-3 py-2">Clusters</th><th className="px-3 py-2">Spread (m)</th><th className="px-3 py-2">Quality flags</th></tr></thead><tbody>{selectedRows.map((row) => <tr key={`${row.transect_id}-${row.year}`} className="border-t"><td className="px-3 py-2">T-{String(row.transect_id).padStart(3, "0")}</td><td className="px-3 py-2">{row.year}</td><td className="px-3 py-2 font-mono">{row.offset_m_vs_2023.toFixed(1)}</td><td className="px-3 py-2">{row.n_clusters}</td><td className="px-3 py-2">{row.cluster_spread_m.toFixed(1)}</td><td className="px-3 py-2">{[row.flag_multi_cluster && "multiple clusters", row.flag_chain_along_transect && "chain", row.flag_large_offset && "large offset"].filter(Boolean).join(", ") || "None"}</td></tr>)}</tbody></table></div>
        </Panel>

        <Panel className="mt-6" title="Trend results and coverage" badges={<ProvenanceRow kinds={["historical", "satellite"]} />}>
          <div className="mb-4 flex flex-wrap gap-2">{Object.entries(TRANSECT_STATUS).map(([status, info]) => <span key={status} className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"><span className="size-2 rounded-full" style={{ background: info.color }} />{info.label}: {counts[status as keyof typeof counts]}</span>)}</div>
          <div className="max-h-[420px] overflow-auto rounded-md border"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-muted"><tr><th className="px-3 py-2">Transect</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Slope estimate (m/yr)</th><th className="px-3 py-2">95% interval (m/yr)</th><th className="px-3 py-2">Years</th></tr></thead><tbody>{transects.features.map((feature) => <tr key={feature.id} className="border-t"><td className="px-3 py-2 font-mono">T-{feature.id.padStart(3, "0")}</td><td className="px-3 py-2">{TRANSECT_STATUS[feature.status].label}</td><td className="px-3 py-2 font-mono">{feature.properties.slope_m_per_yr?.toFixed(3) ?? "—"}</td><td className="px-3 py-2 font-mono">{feature.properties.ci_lo == null || feature.properties.ci_hi == null ? "—" : `${feature.properties.ci_lo.toFixed(3)} to ${feature.properties.ci_hi.toFixed(3)}`}</td><td className="px-3 py-2">{feature.properties.n_years_observed}</td></tr>)}</tbody></table></div>
          <p className="mt-3 text-xs text-muted-foreground">{report.conclusion} The source report’s detection limit is {report.detection_limit}.</p>
        </Panel>
      </PageBody>
    </>
  );
}
