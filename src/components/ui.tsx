"use client";

import { ConvexError } from "convex/values";
import { useState, type ReactNode } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";

export type Loan = FunctionReturnType<typeof api.loans.myRequests>[number];

// Runs a Convex call, keeping a busy flag and a readable error for the UI.
export function useRun() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e instanceof ConvexError ? String(e.data) : "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export function ErrorText({ error }: { error: string | null }) {
  return error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null;
}

export function PageTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
      {hint && <p className="mt-1 text-sm text-stone-600">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">{children}</p>;
}

export function Loading() {
  return <p className="text-sm text-stone-500">Loading...</p>;
}

const tones = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-red-200",
  grey: "bg-stone-100 text-stone-700 ring-stone-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
};

export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}

export function LoanStatus({ loan }: { loan: Pick<Loan, "status" | "overdue"> }) {
  if (loan.overdue) return <Badge tone="red">Overdue</Badge>;
  const map = {
    pending: <Badge tone="amber">Pending</Badge>,
    approved: <Badge tone="green">On loan</Badge>,
    declined: <Badge tone="grey">Declined</Badge>,
    returned: <Badge tone="blue">Returned</Badge>,
  };
  return map[loan.status];
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function timeAgo(ms: number, now = Date.now()) {
  const minutes = Math.round((ms - now) / 60_000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

const activityLabel = {
  notification_sent: "Notification sent",
  notification_failed: "Notification failed",
  reminder_sent: "Reminder sent",
  reminder_failed: "Reminder failed",
};

export function Activity({ items }: { items: Loan["activity"] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-stone-500">
      {items.map((item, i) => (
        <li key={i} className={item.kind.endsWith("_failed") ? "text-red-700" : undefined}>
          {activityLabel[item.kind]} {timeAgo(item.at)}
        </li>
      ))}
    </ul>
  );
}

export function LoanRow({ loan, who, children }: { loan: Loan; who: string; children?: ReactNode }) {
  return (
    <li className="card flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium">{loan.toolName}</span>
          <LoanStatus loan={loan} />
        </div>
        <p className="mt-1 text-sm text-stone-600">
          {who} &middot; {loan.startDate} to {loan.endDate}
        </p>
        <Activity items={loan.activity} />
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </li>
  );
}
