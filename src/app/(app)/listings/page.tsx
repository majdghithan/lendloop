"use client";

import { useT } from "@/lib/i18n";
import { useMutation, useQuery } from "convex/react";
import { PackagePlus, Pencil, Plus } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { CATEGORIES, CONDITIONS } from "../../../../convex/model";
import { categoryImage } from "@/components/CategoryTiles";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ToolDialog } from "@/components/ToolForm";
import { EmptyState, ListSkeleton, PageHeader, StatusBadge, useRun } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ListingsPage() {
  const tools = useQuery(api.tools.mine);
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const remove = useMutation(api.tools.remove);
  const { run, busy } = useRun();
  const t = useT();

  return (
    <>
      <PageHeader
        title={t("My listings")}
        description={t("Tools you lend out.")}
        action={
          <ToolDialog
            title={t("List a tool")}
            description={t("Neighbours see it under All tools and can ask to borrow it.")}
            submitLabel={t("List it")}
            onSubmit={(input) => run(() => create(input), t('Listed "{name}"', { name: input.name }))}
            trigger={
              <Button>
                <Plus /> {t("List a tool")}
              </Button>
            }
          />
        }
      />

      {tools === undefined ? (
        <ListSkeleton />
      ) : tools.length === 0 ? (
        <EmptyState icon={PackagePlus} title={t("You haven't listed anything yet")}>
          {t("The drill in your shed could save a neighbour a trip to the shop. Use “List a tool” to add it.")}
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {tools.map((tool) => (
            <li key={tool._id}>
              <Card className="py-0">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local, already sized */}
                    <img src={categoryImage(tool.category)} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{tool.name}</span>
                        {tool.available ? <StatusBadge tone="green">{t("Available")}</StatusBadge> : <StatusBadge tone="amber">{t("On loan")}</StatusBadge>}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t(CATEGORIES[tool.category])} · {t(CONDITIONS[tool.condition])}
                        {tool.description && ` · ${tool.description}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <ToolDialog
                      title={t("Edit {name}", { name: tool.name })}
                      description={t("Changes show up for everyone straight away.")}
                      submitLabel={t("Save changes")}
                      initial={{ name: tool.name, category: tool.category, condition: tool.condition, description: tool.description, location: tool.location }}
                      onSubmit={(input) => run(() => update({ toolId: tool._id, ...input }), t("Changes saved"))}
                      trigger={
                        <Button variant="outline" size="sm">
                          <Pencil /> {t("Edit")}
                        </Button>
                      }
                    />
                    <ConfirmButton
                      title={t('Delete "{name}"?', { name: tool.name })}
                      description={t("It disappears from All tools and any pending requests for it are declined. This can't be undone.")}
                      confirmLabel={t("Delete tool")}
                      disabled={busy}
                      onConfirm={() => run(() => remove({ toolId: tool._id }), t('Deleted "{name}"', { name: tool.name }))}
                    >
                      {t("Delete")}
                    </ConfirmButton>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
