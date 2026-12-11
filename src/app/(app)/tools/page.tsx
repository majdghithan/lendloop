"use client";

import { useT } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { BadgeCheck, LayoutGrid, LocateFixed, Map as MapIcon, MapPin, PackageSearch, X } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { CATEGORIES, CONDITIONS, type Category } from "../../../../convex/model";
import { CategoryTiles, categoryImage } from "@/components/CategoryTiles";
import { ConfirmButton } from "@/components/ConfirmButton";
import { RequestDialog } from "@/components/RequestDialog";
import { UserAvatar } from "@/components/UserAvatar";
import { distanceKm, formatDistance, ToolsMap, useMyLocation } from "@/components/map";
import { EmptyState, ListSkeleton, PageHeader, StatusBadge, useRun } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Tool = FunctionReturnType<typeof api.tools.list>["page"][number];

const PAGE_SIZE = 9;

export default function ToolsPage() {
  const [category, setCategory] = useState<Category | "">("");
  const [view, setView] = useState<"grid" | "map">("grid");
  // Filtering happens on the server; changing the category restarts pagination.
  const { results, status: pageStatus, loadMore } = usePaginatedQuery(api.tools.list, category ? { category } : {}, { initialNumItems: PAGE_SIZE });
  const counts = useQuery(api.tools.categoryCounts) ?? {};
  const me = useQuery(api.users.me);
  const { location: you, status, locate } = useMyLocation();
  const t = useT();
  const loading = pageStatus === "LoadingFirstPage";
  const total = category ? counts[category] : Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  // Distance sort applies to the tools loaded so far.
  const tools = useMemo(() => {
    const list = results;
    if (!you) return list;
    return [...list].sort((a, b) => (a.location ? distanceKm(you, a.location) : 1e9) - (b.location ? distanceKm(you, b.location) : 1e9));
  }, [results, you]);

  return (
    <>
      <PageHeader
        title={t("All tools")}
        description={t("Everything your neighbours are lending. Pick a category or browse the map.")}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => locate()} disabled={status === "asking"}>
              <LocateFixed /> {t(you ? "Near you" : status === "asking" ? "Locating..." : "Sort by distance")}
            </Button>
            <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && setView(v as "grid" | "map")} aria-label={t("Map")}>
              <ToggleGroupItem value="grid" aria-label={t("Grid")}>
                <LayoutGrid />
              </ToggleGroupItem>
              <ToggleGroupItem value="map" aria-label={t("Map")}>
                <MapIcon />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        }
      />

      <CategoryTiles counts={counts} selected={category} onSelect={setCategory} />

      <div className="mt-8 mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">
          {t(category ? CATEGORIES[category] : "Everything")}
          {total !== undefined && <span className="ms-2 text-sm font-normal text-muted-foreground">{total}</span>}
        </h2>
        {category && (
          <Button variant="ghost" size="sm" onClick={() => setCategory("")}>
            <X /> {t("Clear filter")}
          </Button>
        )}
      </div>
      {status === "denied" && (
        <p className="mb-4 text-sm text-muted-foreground">{t("Location access was blocked, so tools are shown newest first.")}</p>
      )}

      {loading ? (
        <ListSkeleton grid rows={4} />
      ) : tools.length === 0 ? (
        <EmptyState icon={PackageSearch} title={t("Nothing here yet")}>
          {t("No tools in this category. Try another one, or list something yourself.")}
        </EmptyState>
      ) : view === "map" ? (
        <div className="h-[560px] overflow-hidden rounded-2xl border">
          <ToolsMap
            you={you}
            tools={tools
              .filter((tool) => tool.location)
              .map((tool) => ({ id: tool._id, location: tool.location!, available: tool.available, popup: <MapPopup tool={tool} you={you} /> }))}
          />
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool._id}>
              <ToolCard tool={tool} you={you} isAdmin={!!me?.isAdmin} />
            </li>
          ))}
        </ul>
      )}
      {!loading && tools.length > 0 && pageStatus !== "Exhausted" && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <Button variant="outline" onClick={() => loadMore(PAGE_SIZE)} disabled={pageStatus === "LoadingMore"}>
            {t(pageStatus === "LoadingMore" ? "Loading..." : "Load more tools")}
          </Button>
          <p className="text-xs text-muted-foreground">
            {total ? t("Showing {n} of {total}", { n: tools.length, total }) : t("Showing {n}", { n: tools.length })}
          </p>
        </div>
      )}
    </>
  );
}

function ToolCard({ tool, you, isAdmin }: { tool: Tool; you: { lat: number; lng: number } | null; isAdmin: boolean }) {
  const remove = useMutation(api.tools.remove);
  const { run, busy } = useRun();
  const t = useT();
  return (
    <Card className="h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
        <img src={categoryImage(tool.category)} alt="" className="h-full w-full object-cover" />
        <span className="absolute top-3 start-3">
          {tool.available ? <StatusBadge tone="green">{t("Available")}</StatusBadge> : <StatusBadge tone="amber">{t("On loan")}</StatusBadge>}
        </span>
        {you && tool.location && (
          <span className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-sm">
            <MapPin className="size-3" /> {formatDistance(distanceKm(you, tool.location), t)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div>
          <p className="font-semibold leading-tight">{tool.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(CATEGORIES[tool.category])} · {t(CONDITIONS[tool.condition])}
          </p>
        </div>
        {tool.description && <p className="line-clamp-2 text-sm text-muted-foreground">{tool.description}</p>}
        <div className="mt-auto flex items-center gap-2 pt-3">
          <UserAvatar name={tool.owner.name} imageUrl={tool.owner.imageUrl} className="size-7" />
          <span className="text-sm">{tool.isMine ? t("You") : tool.owner.name}</span>
          {tool.owner.trustedLender && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700" title={t("Trusted Lender")}>
              <BadgeCheck className="size-4" /> {t("Trusted")}
            </span>
          )}
        </div>
      </div>
      {(!tool.isMine || isAdmin) && (
        <div className="flex gap-2 border-t bg-muted/30 px-5 py-3">
          {!tool.isMine && <RequestDialog toolId={tool._id} toolName={tool.name} className="flex-1" />}
          {isAdmin && (
            <ConfirmButton
              title={t('Remove "{name}"?', { name: tool.name })}
              description={t("The listing disappears for everyone and its pending requests are declined. This can't be undone.")}
              confirmLabel={t("Remove listing")}
              disabled={busy}
              onConfirm={() => run(() => remove({ toolId: tool._id }), t('Removed "{name}"', { name: tool.name }))}
            >
              {t("Remove")}
            </ConfirmButton>
          )}
        </div>
      )}
    </Card>
  );
}

function MapPopup({ tool, you }: { tool: Tool; you: { lat: number; lng: number } | null }) {
  const t = useT();
  return (
    <div className="w-56 space-y-2 font-sans">
      {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
      <img src={categoryImage(tool.category)} alt="" className="h-24 w-full rounded-md object-cover" />
      <div>
        <p className="text-sm font-semibold leading-tight">{tool.name}</p>
        <p className="text-xs text-muted-foreground">
          {t(CATEGORIES[tool.category])} · {t(tool.available ? "Available" : "On loan")}
          {you && tool.location && ` · ${formatDistance(distanceKm(you, tool.location), t)}`}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <UserAvatar name={tool.owner.name} imageUrl={tool.owner.imageUrl} className="size-6" />
        <span className="text-xs">{tool.isMine ? t("You") : tool.owner.name}</span>
      </div>
      {!tool.isMine && <RequestDialog toolId={tool._id} toolName={tool.name} className="w-full" />}
    </div>
  );
}
