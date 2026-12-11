"use client";

import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation } from "convex/react";
import type { DateRange } from "react-day-picker";
import { arSA } from "react-day-picker/locale";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { formatRange, useRun } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Local calendar date as YYYY-MM-DD (toISOString would shift it to UTC).
function toDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function RequestDialog({ toolId, toolName, className }: { toolId: Id<"tools">; toolName: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState<DateRange | undefined>();
  const request = useMutation(api.loans.request);
  const { run, busy } = useRun();
  const t = useT();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = range?.from && toDay(range.from);
  const end = range?.from && toDay(range.to ?? range.from);

  async function send() {
    if (!start || !end) return;
    const ok = await run(() => request({ toolId, startDate: start, endDate: end }), t("Request sent. Track it under My requests."));
    if (ok) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setRange(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className={className}>
          {t("Request to borrow")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Borrow {name}", { name: toolName })}</DialogTitle>
          <DialogDescription>{t("Pick the days you need it. The owner approves or declines.")}</DialogDescription>
        </DialogHeader>
        <Calendar mode="range" selected={range} onSelect={setRange} disabled={{ before: today }} locale={t.locale === "ar" ? arSA : undefined} dir={t.locale === "ar" ? "rtl" : "ltr"} className="mx-auto rounded-lg border" />
        <p className="text-center text-sm text-muted-foreground" aria-live="polite">
          {start && end ? formatRange(start, end, t) : t("No dates selected")}
        </p>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("Cancel")}</Button>
          </DialogClose>
          <Button onClick={send} disabled={!start || busy}>
            {t(busy ? "Sending..." : "Send request")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
