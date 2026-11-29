import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MapPin } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ProvenanceBadge } from "@/components/data/ProvenanceBadge";
import { CoastalMapLazy } from "@/components/map/CoastalMapLazy";
import { transectQuery, transectsQuery } from "@/lib/api/queries";
import type { CoastalTransect } from "@/lib/api/types";
import { TRANSECT_STATUS } from "@/lib/coastguard";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="font-mono text-sm font-medium tabular">{children}</dd></div>;
}

function TransectDetails({ transect }: { transect: CoastalTransect }) {
  const detail = useQuery(transectQuery(transect.id));
  const allTransects = useQuery(transectsQuery).data?.features ?? [transect];
  const status = TRANSECT_STATUS[transect.status];
  const observations = detail.data?.observations ?? [];
  const p = transect.properties;

  return (
    <>
      <div className="bg-hero px-6 pb-6 pt-7 text-navy-foreground">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs tracking-wider text-turquoise">{transect.name}</span>
          <ProvenanceBadge kind="historical" tone="dark" />
        </div>
        <SheetTitle className="mt-2 font-display text-2xl font-semibold text-navy-foreground">{status.label}</SheetTitle>
        <SheetDescription className="mt-1 text-sm text-navy-muted">Historical transect analysis · {p.n_years_observed} observations where available</SheetDescription>
      </div>

      <section className="border-t px-6 py-5">
        <h3 className="eyebrow mb-3 text-muted-foreground">Location and status</h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-44 overflow-hidden rounded-lg border bg-muted/40">
            <CoastalMapLazy segments={allTransects} selectedId={transect.id} compact />
          </div>
          <dl className="grid grid-cols-2 gap-3 content-start">
            <Fact label="Center"><span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-primary" />{transect.centroid[0].toFixed(5)}, {transect.centroid[1].toFixed(5)}</span></Fact>
            <Fact label="Status"><span style={{ color: status.color }}>{status.label}</span></Fact>
            <Fact label="Observed years">{p.n_years_observed}</Fact>
            <Fact label="Analysis span">{p.span_yr == null ? "—" : `${p.span_yr} years`}</Fact>
          </dl>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{status.description}</p>
      </section>

      <section className="border-t px-6 py-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="eyebrow text-muted-foreground">Measured historical offsets</h3>
          <ProvenanceBadge kind="historical" />
        </div>
        {detail.isPending ? <Skeleton className="h-48 w-full" /> : observations.length ? (
          <>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={observations} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
                  <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" />
                  <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} allowDecimals={false} />
                  <YAxis unit=" m" width={56} />
                  <Tooltip formatter={(value) => [`${Number(value).toFixed(1)} m`, "Offset vs 2023 reference"]} labelFormatter={(year) => `Year ${year}`} />
                  <Line dataKey="offset_m_vs_2023" name="Offset vs 2023 reference" stroke="var(--prov-historical)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">These are historical measurements against the 2023 reference. At 30 m imagery resolution, the source analysis does not establish predictive change.</p>
            <div className="mt-3 overflow-x-auto rounded-md border">
              <table className="w-full text-left text-xs"><thead className="bg-muted"><tr><th className="px-3 py-2">Year</th><th className="px-3 py-2">Offset (m)</th><th className="px-3 py-2">Clusters</th><th className="px-3 py-2">Spread (m)</th><th className="px-3 py-2">Flags</th></tr></thead>
                <tbody>{observations.map((row) => <tr key={`${row.transect_id}-${row.year}`} className="border-t"><td className="px-3 py-2">{row.year}</td><td className="px-3 py-2 font-mono">{row.offset_m_vs_2023.toFixed(1)}</td><td className="px-3 py-2">{row.n_clusters}</td><td className="px-3 py-2">{row.cluster_spread_m.toFixed(1)}</td><td className="px-3 py-2">{[row.flag_multi_cluster && "multiple clusters", row.flag_chain_along_transect && "chain", row.flag_large_offset && "large offset"].filter(Boolean).join(", ") || "None"}</td></tr>)}</tbody>
              </table>
            </div>
          </>
        ) : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No validated historical observations are available for this transect.</p>}
      </section>

      {p.slope_m_per_yr != null ? (
        <section className="border-t px-6 py-5">
          <h3 className="eyebrow mb-3 text-muted-foreground">Trend analysis</h3>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact label="Estimated slope">{p.slope_m_per_yr.toFixed(3)} m/yr</Fact>
            <Fact label="95% interval">{p.ci_lo?.toFixed(3) ?? "—"} to {p.ci_hi?.toFixed(3) ?? "—"}</Fact>
            <Fact label="OLS R²">{p.r2_ols?.toFixed(3) ?? "—"}</Fact>
            <Fact label="OLS p-value">{p.p_ols?.toFixed(3) ?? "—"}</Fact>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Exploratory historical estimate only. The analysis classifies this transect as “{p.trend_class ?? status.label}”; it is not a forecast.</p>
        </section>
      ) : null}
    </>
  );
}

export function SegmentDetailsSheet({ segment, onClose }: { segment: CoastalTransect | null; onClose: () => void }) {
  const [shown, setShown] = useState(segment);
  useEffect(() => { if (segment) setShown(segment); }, [segment]);
  return (
    <Sheet open={Boolean(segment)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-3xl [&>button]:text-navy-foreground">
        {shown ? <TransectDetails key={shown.id} transect={shown} /> : null}
      </SheetContent>
    </Sheet>
  );
}
