import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { daysBetween } from "./lib/dates";
import { vAutomationKind } from "./model";

export const reminderKey = (loanId: string, day: string) => `reminder:${loanId}:${day}`;

// Idempotent write-back from n8n (and from Convex itself when it gives up on n8n).
// One row per idempotency key: a retry of the same action is a no-op, except that a
// success may replace an earlier failure for the same key.
export const record = internalMutation({
  args: {
    loanId: v.string(),
    kind: vAutomationKind,
    idempotencyKey: v.string(),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const loanId = ctx.db.normalizeId("loans", args.loanId);
    if (!loanId || !(await ctx.db.get(loanId))) throw new ConvexError("Unknown loan.");
    if (!keyMatches(args.kind, args.idempotencyKey, loanId)) {
      throw new ConvexError("Idempotency key does not match the loan or kind.");
    }

    const detail = args.detail?.slice(0, 200);
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_key", (q) => q.eq("idempotencyKey", args.idempotencyKey))
      .unique();
    if (!existing) {
      await ctx.db.insert("automationEvents", { ...args, loanId, detail, at: Date.now() });
      return "created";
    }
    if (existing.kind.endsWith("_failed") && !args.kind.endsWith("_failed")) {
      await ctx.db.patch(existing._id, { kind: args.kind, detail, at: Date.now() });
      return "updated";
    }
    return "duplicate";
  },
});

function keyMatches(kind: string, key: string, loanId: string): boolean {
  if (kind.startsWith("reminder_")) {
    return new RegExp(`^reminder:${loanId}:\\d{4}-\\d{2}-\\d{2}$`).test(key);
  }
  return new RegExp(`^(requested|approved|declined|returned):${loanId}$`).test(key);
}

// Approved loans past their end date that have not had a successful reminder today.
export const overdueLoans = internalQuery({
  args: { day: v.string() },
  handler: async (ctx, { day }) => {
    // ponytail: capped at 500 per run; page through if a neighbourhood ever has more overdue loans.
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_end", (q) => q.eq("status", "approved").lt("endDate", day))
      .take(500);
    const result = [];
    for (const loan of loans) {
      const idempotencyKey = reminderKey(loan._id, day);
      const sent = await ctx.db
        .query("automationEvents")
        .withIndex("by_key", (q) => q.eq("idempotencyKey", idempotencyKey))
        .unique();
      if (sent?.kind === "reminder_sent") continue;
      const borrower = await ctx.db.get(loan.borrowerId);
      if (!borrower) continue;
      result.push({
        loanId: loan._id,
        idempotencyKey,
        borrower: { clerkUserId: borrower.clerkUserId, name: borrower.name },
        toolName: loan.toolName,
        endDate: loan.endDate,
        daysOverdue: daysBetween(loan.endDate, day),
      });
    }
    return result;
  },
});
