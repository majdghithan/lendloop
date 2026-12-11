"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CATEGORIES, CONDITIONS, type Category } from "../../../../convex/model";
import { Badge, Empty, ErrorText, Loading, PageTitle, useRun } from "@/components/ui";

export default function ToolsPage() {
  const [category, setCategory] = useState<Category | "">("");
  const tools = useQuery(api.tools.list, category ? { category } : {});
  const me = useQuery(api.users.me);
  const remove = useMutation(api.tools.remove);
  const { run, error } = useRun();

  return (
    <>
      <PageTitle hint="Everything your neighbours are lending.">All tools</PageTitle>
      <label className="mb-6 flex items-center gap-2 text-sm">
        Category
        <select className="field w-auto" value={category} onChange={(e) => setCategory(e.target.value as Category | "")}>
          <option value="">All categories</option>
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <ErrorText error={error} />
      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty>No tools in this category yet.</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {tools.map((tool) => (
            <li key={tool._id} className="card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">{tool.name}</span>
                {tool.available ? <Badge tone="green">Available</Badge> : <Badge tone="amber">On loan</Badge>}
              </div>
              <p className="text-xs text-stone-500">
                {CATEGORIES[tool.category]} &middot; {CONDITIONS[tool.condition]}
              </p>
              {tool.description && <p className="text-sm text-stone-700">{tool.description}</p>}
              <p className="flex items-center gap-2 text-xs text-stone-500">
                Lent by {tool.isMine ? "you" : tool.owner.name}
                {tool.owner.trustedLender && <Badge tone="blue">Trusted Lender</Badge>}
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                {!tool.isMine && <RequestForm toolId={tool._id} />}
                {me?.isAdmin && (
                  <button
                    className="btn-danger"
                    onClick={() => confirm(`Remove "${tool.name}" for everyone?`) && run(() => remove({ toolId: tool._id }))}
                  >
                    Remove listing
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function RequestForm({ toolId }: { toolId: Id<"tools"> }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStart] = useState(today);
  const [endDate, setEnd] = useState(today);
  const request = useMutation(api.loans.request);
  const { run, busy, error } = useRun();

  if (done) return <p className="text-sm text-emerald-700">Request sent. Track it under My requests.</p>;
  if (!open) return <button className="btn-primary" onClick={() => setOpen(true)}>Request to borrow</button>;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await run(() => request({ toolId, startDate, endDate }))) setDone(true);
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs">
          From
          <input type="date" className="field mt-1" min={today} required value={startDate} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="text-xs">
          Until
          <input type="date" className="field mt-1" min={startDate} required value={endDate} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button className="btn-primary" disabled={busy}>Send request</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <ErrorText error={error} />
    </form>
  );
}
