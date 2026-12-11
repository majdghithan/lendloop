"use client";

import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { Bell, BellOff, CheckCheck, CircleCheck, CircleX, Inbox, Undo2 } from "lucide-react";
import { api } from "../../convex/_generated/api";
import type { LoanEvent } from "../../convex/model";
import { timeAgo } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const icons: Record<LoanEvent, typeof Bell> = { requested: Inbox, approved: CircleCheck, declined: CircleX, returned: Undo2 };
// Requests land with the lender, everything else with the borrower.
const target: Record<LoanEvent, string> = { requested: "/incoming", approved: "/requests", declined: "/requests", returned: "/requests" };

export function NotificationsBell() {
  const data = useQuery(api.notifications.mine);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const markRead = useMutation(api.notifications.markRead);
  const unread = data?.unread ?? 0;
  const t = useT();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `${t("Notifications")} (${unread})` : t("Notifications")}>
          <Bell className="size-[1.15rem]" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -end-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-background">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">{t("Notifications")}</p>
          {unread > 0 && (
            <Button variant="ghost" size="xs" onClick={() => markAllRead()}>
              <CheckCheck /> {t("Mark all read")}
            </Button>
          )}
        </div>
        {!data || data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground">
            <BellOff className="size-5" />
            {t("Nothing yet. Requests and replies show up here.")}
          </div>
        ) : (
          <ul className="max-h-96 overflow-y-auto">
            {data.items.map((n) => {
              const Icon = icons[n.event];
              return (
                <li key={n._id}>
                  <Link
                    href={target[n.event]}
                    onClick={() => !n.read && markRead({ notificationId: n._id })}
                    className={cn("flex gap-3 border-b px-4 py-3 last:border-0 hover:bg-muted/60", !n.read && "bg-accent/40")}
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-primary ring-1 ring-border">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-snug">{t.server(n.title)}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{t.server(n.body)}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">{timeAgo(n._creationTime, t.intl)}</span>
                    </span>
                    {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-label={t("Unread")} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
