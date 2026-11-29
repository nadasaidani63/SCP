import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { PanelRightOpen, Search } from "lucide-react";
import { CoastalMapLazy } from "@/components/map/CoastalMapLazy";
import { SegmentDetailsSheet } from "@/components/segment/SegmentDetailsSheet";
import { Input } from "@/components/ui/input";
import { transectsQuery } from "@/lib/api/queries";
import { TRANSECT_STATUS } from "@/lib/coastguard";
import { PageBody, PageHeader } from "@/components/layout/PageHeader";
import { ProvenanceBadge } from "@/components/data/ProvenanceBadge";

export const Route = createFileRoute("/map")({
  head: () => ({ meta: [{ title: "Historical Transect Map — CoastGuard AI" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(transectsQuery),
  component: MapPage,
});

function MapPage() {
  const { data } = useSuspenseQuery(transectsQuery);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string; nonce: number } | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const list = useMemo(
    () =>
      data.features.filter(
        (item) =>
          !query.trim() ||
          `${item.id} ${item.name} ${item.status}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [data.features, query],
  );
  const details = data.features.find((feature) => feature.id === detailsId) ?? null;
  const focusTransect = (id: string) => {
    setSelected(id);
    setFocus({ id, nonce: Date.now() });
  };

  return (
    <>
      <PageHeader
        eyebrow="Hammamet · Tunisia"
        title="Historical transect map"
        description={`${data.features.length} transects from the CoastGuard analysis. Colors describe data coverage and detectability, not erosion risk.`}
        actions={<ProvenanceBadge kind="historical" tone="dark" />}
      />
      <PageBody>
        <div className="flex min-h-[72vh] flex-col overflow-hidden rounded-xl border bg-navy lg:flex-row">
          <aside className="flex w-full flex-col border-r border-navy-border text-navy-foreground lg:w-80">
            <div className="space-y-3 border-b border-navy-border p-4">
              <p className="eyebrow text-turquoise">Search transect</p>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 size-4 text-navy-muted" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Transect 10 or status…"
                  className="border-navy-border bg-navy-deep pl-8 text-navy-foreground"
                />
              </div>
              <p className="text-xs text-navy-muted">
                {list.length} of {data.features.length} transects · click a line to inspect
              </p>
            </div>
            <ul className="max-h-72 flex-1 overflow-y-auto lg:max-h-[60vh]">
              {list.map((item) => (
                <li
                  key={item.id}
                  className={`group flex items-center hover:bg-navy-soft ${selected === item.id ? "bg-navy-soft" : ""}`}
                >
                  <button
                    onClick={() => focusTransect(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pl-4 pr-1 text-left text-sm"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: TRANSECT_STATUS[item.status].color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </button>
                  <button
                    onClick={() => setDetailsId(item.id)}
                    aria-label={`Open details for ${item.name}`}
                    title="Open transect details"
                    className="mr-2 rounded p-1.5 text-navy-muted hover:bg-navy-border hover:text-navy-foreground"
                  >
                    <PanelRightOpen className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-2 border-t border-navy-border p-4 text-xs">
              {Object.entries(TRANSECT_STATUS).map(([key, status]) => (
                <div key={key} className="flex items-center gap-2 text-navy-muted">
                  <span className="size-2 rounded-full" style={{ background: status.color }} />
                  {status.label}
                </div>
              ))}
            </div>
          </aside>
          <div className="h-[65vh] flex-1 lg:h-auto">
            <CoastalMapLazy
              segments={data.features}
              selectedId={selected}
              focusRequest={focus}
              onSelect={setSelected}
              onOpenDetails={setDetailsId}
            />
          </div>
        </div>
      </PageBody>
      <SegmentDetailsSheet segment={details} onClose={() => setDetailsId(null)} />
    </>
  );
}
