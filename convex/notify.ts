import { v } from "convex/values";
import { env, internalAction, internalQuery, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { signedHeaders } from "./lib/hmac";
import { type LoanEvent, vLoanEvent } from "./model";

const MAX_ATTEMPTS = 5;
const BACKOFF_MS = [10_000, 60_000, 5 * 60_000, 30 * 60_000]; // wait before attempt 2, 3, 4, 5

export const eventId = (event: LoanEvent, loanId: Id<"loans">) => `${event}:${loanId}`;

// Called from mutations: writes the in-app notification and schedules the n8n call.
// Both only happen if the mutation commits.
export async function notifyLoanEvent(ctx: MutationCtx, loanId: Id<"loans">, event: LoanEvent) {
  const loan = await ctx.db.get(loanId);
  if (loan) {
    // A new request goes to the lender; every later change goes to the borrower (same rule as n8n).
    const [lender, borrower] = await Promise.all([ctx.db.get(loan.lenderId), ctx.db.get(loan.borrowerId)]);
    const text = inAppText(event, loan.toolName, lender?.name ?? "The lender", borrower?.name ?? "A neighbour");
    await ctx.db.insert("notifications", {
      userId: event === "requested" ? loan.lenderId : loan.borrowerId,
      loanId,
      event,
      ...text,
      body: `${text.body} (${loan.startDate === loan.endDate ? loan.startDate : `${loan.startDate} to ${loan.endDate}`})`,
      read: false,
    });
  }
  await ctx.scheduler.runAfter(0, internal.notify.send, { loanId, event, attempt: 1 });
}

export function inAppText(event: LoanEvent, tool: string, lender: string, borrower: string) {
  switch (event) {
    case "requested":
      return { title: `${borrower} wants to borrow your ${tool}`, body: "Approve or decline it under Incoming." };
    case "approved":
      return { title: `${lender} approved your request`, body: `You can pick up the ${tool}.` };
    case "declined":
      return { title: `Request for ${tool} declined`, body: `${lender} can't lend it this time.` };
    case "returned":
      return { title: `${tool} marked as returned`, body: `Thanks for borrowing from ${lender}.` };
  }
}

// Exactly what n8n needs to notify one person, nothing more: no emails, no other party.
export const payload = internalQuery({
  args: { loanId: v.id("loans"), event: vLoanEvent },
  handler: async (ctx, { loanId, event }) => {
    const loan = await ctx.db.get(loanId);
    if (!loan) return null;
    // A new request goes to the lender; every later change goes to the borrower.
    const recipient = await ctx.db.get(event === "requested" ? loan.lenderId : loan.borrowerId);
    if (!recipient) return null;
    return {
      eventId: eventId(event, loanId),
      event,
      loanId,
      recipient: { clerkUserId: recipient.clerkUserId, name: recipient.name },
      toolName: loan.toolName,
      startDate: loan.startDate,
      endDate: loan.endDate,
    };
  },
});

export const send = internalAction({
  args: { loanId: v.id("loans"), event: vLoanEvent, attempt: v.number() },
  handler: async (ctx, args) => {
    const body = await ctx.runQuery(internal.notify.payload, { loanId: args.loanId, event: args.event });
    if (!body) return;
    const json = JSON.stringify(body);

    let error: string;
    try {
      const res = await fetch(env.N8N_REQUEST_WEBHOOK_URL, {
        method: "POST",
        headers: await signedHeaders(env.LENDLOOP_HMAC_SECRET, json),
        body: json,
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) return;
      error = `n8n answered HTTP ${res.status}`;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }

    if (args.attempt < MAX_ATTEMPTS) {
      console.warn(`notify ${body.eventId} attempt ${args.attempt} failed: ${error}`);
      await ctx.scheduler.runAfter(BACKOFF_MS[args.attempt - 1], internal.notify.send, {
        ...args,
        attempt: args.attempt + 1,
      });
      return;
    }
    // Out of retries: record it so the failure shows on the loan instead of vanishing.
    console.error(`notify ${body.eventId} gave up after ${MAX_ATTEMPTS} attempts: ${error}`);
    await ctx.runMutation(internal.automation.record, {
      loanId: args.loanId,
      kind: "notification_failed",
      idempotencyKey: body.eventId,
      detail: error.slice(0, 200),
    });
  },
});
