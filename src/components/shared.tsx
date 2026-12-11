"use client";

import { ConvexError } from "convex/values";
import { useState, type ReactNode } from "react";
import type { FunctionReturnType } from "convex/server";
import { toast } from "sonner";
import { Bike, CalendarRange, CircleAlert, CircleCheck, CookingPot, Drill, Package, Shovel, SprayCan, Tent, Wrench, type LucideIcon } from "lucide-react";
import type { api } from "../../convex/_generated/api";
import type { Category } from "../../convex/model";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/UserAvatar";
import { useT, type T } from "@/lib/i18n";

export type Loan = FunctionReturnType<typeof api.loans.myRequests>[number];

// Runs a Convex call with a busy flag. Errors show as a toast; `success` adds one on success.
export function useRun() {
  const [busy, setBusy] = useState(false);
  const t = useT();
  // `success` is already translated by the caller; server errors are translated here.
  async function run(fn: () => Promise<unknown>, success?: string) {
    setBusy(true);
    try {
      await fn();
      if (success) toast.success(success);
      return true;
    } catch (e) {
      toast.error(t(e instanceof ConvexError ? String(e.data) : "Something went wrong. Please try again."));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}

export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <Empty className="rounded-xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function ListSkeleton({ rows = 3, grid = false }: { rows?: number; grid?: boolean }) {
  const t = useT();
  return (
    <div className={cn("gap-3", grid ? "grid sm:grid-cols-2" : "flex flex-col")} aria-busy="true" aria-label={t("Loading")}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={grid ? "h-44 rounded-xl" : "h-24 rounded-xl"} />
      ))}
    </div>
  );
}

const tones = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  red: "border-red-200 bg-red-50 text-red-700",
  grey: "border-border bg-muted text-muted-foreground",
  blue: "border-sky-200 bg-sky-50 text-sky-800",
};

export function StatusBadge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <Badge variant="outline" className={tones[tone]}>
      {children}
    </Badge>
  );
}

export function LoanStatus({ loan }: { loan: Pick<Loan, "status" | "overdue"> }) {
  const t = useT();
  if (loan.overdue) return <StatusBadge tone="red">{t("Overdue")}</StatusBadge>;
  const map = {
    pending: <StatusBadge tone="amber">{t("Pending")}</StatusBadge>,
    approved: <StatusBadge tone="green">{t("On loan")}</StatusBadge>,
    declined: <StatusBadge tone="grey">{t("Declined")}</StatusBadge>,
    returned: <StatusBadge tone="blue">{t("Returned")}</StatusBadge>,
  };
  return map[loan.status];
}

export function timeAgo(ms: number, intl = "en", now = Date.now()) {
  const relative = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
  const minutes = Math.round((ms - now) / 60_000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

// Loan dates are stored as YYYY-MM-DD; format without a timezone shift.
export function formatDay(day: string, intl = "en") {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat(intl, { day: "numeric", month: "short" }).format(new Date(y, m - 1, d));
}
export function formatRange(start: string, end: string, t: T) {
  return start === end ? formatDay(start, t.intl) : t("{start} to {end}", { start: formatDay(start, t.intl), end: formatDay(end, t.intl) });
}

const activityLabel = {
  notification_sent: "Notification sent",
  notification_failed: "Notification failed",
  reminder_sent: "Reminder sent",
  reminder_failed: "Reminder failed",
};

function Activity({ items }: { items: Loan["activity"] }) {
  const t = useT();
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item, i) => {
        const failed = item.kind.endsWith("_failed");
        const Icon = failed ? CircleAlert : CircleCheck;
        return (
          <li key={i} className={cn("flex items-center gap-1", failed && "text-destructive")}>
            <Icon className="size-3.5" />
            {t(activityLabel[item.kind])} {timeAgo(item.at, t.intl)}
          </li>
        );
      })}
    </ul>
  );
}

export function LoanCard({ loan, who, person, children }: { loan: Loan; who: string; person: { name: string; imageUrl?: string }; children?: ReactNode }) {
  const t = useT();
  return (
    <Card className="py-0">
      <CardContent className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex min-w-0 gap-3">
          <UserAvatar name={person.name} imageUrl={person.imageUrl} className="size-10" />
          <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium">{loan.toolName}</span>
            <LoanStatus loan={loan} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarRange className="size-3.5" />
            {who} · {formatRange(loan.startDate, loan.endDate, t)}
          </p>
          <Activity items={loan.activity} />
          </div>
        </div>
        {children && <div className="flex shrink-0 gap-2">{children}</div>}
      </CardContent>
    </Card>
  );
}

const categoryIcons: Record<Category, LucideIcon> = {
  power_tools: Drill,
  hand_tools: Wrench,
  garden: Shovel,
  kitchen: CookingPot,
  camping: Tent,
  cleaning: SprayCan,
  sports: Bike,
  other: Package,
};

export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = categoryIcons[category];
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground", className)}>
      <Icon className="size-4" />
    </span>
  );
}
