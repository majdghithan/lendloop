"use client";

import { useState, type FormEvent } from "react";
import { CATEGORIES, CONDITIONS, type Category, type Condition } from "../../convex/model";

export type ToolInput = { name: string; category: Category; condition: Condition; description: string };

const blank: ToolInput = { name: "", category: "power_tools", condition: "good", description: "" };

export function ToolForm({
  initial = blank,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: ToolInput;
  submitLabel: string;
  busy: boolean;
  onSubmit: (input: ToolInput) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [input, setInput] = useState(initial);
  const set = <K extends keyof ToolInput>(key: K, value: ToolInput[K]) => setInput((prev) => ({ ...prev, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if ((await onSubmit(input)) && !onCancel) setInput(blank);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">
        Name
        <input className="field mt-1" required minLength={2} maxLength={80} value={input.name} onChange={(e) => set("name", e.target.value)} placeholder="Cordless drill" />
      </label>
      <label className="text-sm">
        Category
        <select className="field mt-1" value={input.category} onChange={(e) => set("category", e.target.value as Category)}>
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Condition
        <select className="field mt-1" value={input.condition} onChange={(e) => set("condition", e.target.value as Condition)}>
          {Object.entries(CONDITIONS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="text-sm sm:col-span-2">
        Short description
        <textarea className="field mt-1" rows={2} maxLength={500} value={input.description} onChange={(e) => set("description", e.target.value)} placeholder="18V, two batteries, charger included." />
      </label>
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>{submitLabel}</button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
