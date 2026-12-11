"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CATEGORIES, CONDITIONS } from "../../../../convex/model";
import { ToolForm } from "@/components/ToolForm";
import { Badge, Empty, ErrorText, Loading, PageTitle, useRun } from "@/components/ui";

export default function ListingsPage() {
  const tools = useQuery(api.tools.mine);
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const remove = useMutation(api.tools.remove);
  const [editing, setEditing] = useState<Id<"tools"> | null>(null);
  const { run, busy, error } = useRun();

  return (
    <>
      <PageTitle hint="Tools you lend out.">My listings</PageTitle>
      <section className="card mb-8">
        <h2 className="mb-3 font-medium">List a tool</h2>
        <ToolForm submitLabel="List it" busy={busy} onSubmit={(input) => run(() => create(input))} />
        <ErrorText error={editing ? null : error} />
      </section>

      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty>You haven&apos;t listed anything yet.</Empty>
      ) : (
        <ul className="space-y-3">
          {tools.map((tool) =>
            editing === tool._id ? (
              <li key={tool._id} className="card">
                <ToolForm
                  initial={{ name: tool.name, category: tool.category, condition: tool.condition, description: tool.description }}
                  submitLabel="Save"
                  busy={busy}
                  onCancel={() => setEditing(null)}
                  onSubmit={async (input) => {
                    const ok = await run(() => update({ toolId: tool._id, ...input }));
                    if (ok) setEditing(null);
                    return ok;
                  }}
                />
                <ErrorText error={error} />
              </li>
            ) : (
              <li key={tool._id} className="card flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{tool.name}</span>
                    {tool.available ? <Badge tone="green">Available</Badge> : <Badge tone="amber">On loan</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    {CATEGORIES[tool.category]} &middot; {CONDITIONS[tool.condition]}
                  </p>
                  {tool.description && <p className="mt-1 text-sm text-stone-700">{tool.description}</p>}
                </div>
                <div className="flex gap-2">
                  <button className="btn-ghost" onClick={() => setEditing(tool._id)}>Edit</button>
                  <button
                    className="btn-danger"
                    onClick={() => confirm(`Delete "${tool.name}"? Pending requests will be declined.`) && run(() => remove({ toolId: tool._id }))}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </>
  );
}
