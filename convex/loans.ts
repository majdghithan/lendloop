import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { currentUser, ensureUser, requireAdmin } from "./lib/auth";
import { overlaps, today, validateRange } from "./lib/dates";
import { notifyLoanEvent } from "./notify";

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const me = await ensureUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new ConvexError("Listing not found.");
    if (tool.ownerId === me._id) throw new ConvexError("You can't borrow your own tool.");
    validateRange(startDate, endDate);

    const mine = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", me._id))
      .collect();
    const duplicate = mine.some(
      (loan) =>
        loan.toolId === toolId &&
        (loan.status === "pending" || loan.status === "approved") &&
        overlaps(loan, { startDate, endDate }),
    );
    if (duplicate) throw new ConvexError("You already have a request for this tool on those dates.");

    const loanId = await ctx.db.insert("loans", {
      toolId,
      toolName: tool.name,
      lenderId: tool.ownerId,
      borrowerId: me._id,
      startDate,
      endDate,
      status: "pending",
    });
    await notifyLoanEvent(ctx, loanId, "requested");
    return loanId;
  },
});

// Lender only: approve or decline a pending request on their own tool.
export const decide = mutation({
  args: { loanId: v.id("loans"), decision: v.union(v.literal("approved"), v.literal("declined")) },
  handler: async (ctx, { loanId, decision }) => {
    const me = await ensureUser(ctx);
    const loan = await getLoanAsLender(ctx, loanId, me._id);
    if (loan.status !== "pending") throw new ConvexError("This request has already been handled.");

    if (decision === "approved") {
      const approved = await ctx.db
        .query("loans")
        .withIndex("by_tool_status", (q) => q.eq("toolId", loan.toolId).eq("status", "approved"))
        .collect();
      if (approved.some((other) => overlaps(other, loan))) {
        throw new ConvexError("The tool is already lent out for some of those dates.");
      }
    }
    await ctx.db.patch(loanId, { status: decision });
    await notifyLoanEvent(ctx, loanId, decision);
  },
});

// Lender only: the lender confirms they got the tool back.
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const me = await ensureUser(ctx);
    const loan = await getLoanAsLender(ctx, loanId, me._id);
    if (loan.status !== "approved") throw new ConvexError("Only an active loan can be marked returned.");
    await ctx.db.patch(loanId, { status: "returned" });
    await notifyLoanEvent(ctx, loanId, "returned");
  },
});

async function getLoanAsLender(ctx: QueryCtx, loanId: Id<"loans">, userId: Id<"users">) {
  const loan = await ctx.db.get(loanId);
  // Same message for "missing" and "not yours" so ids can't be probed.
  if (!loan || loan.lenderId !== userId) throw new ConvexError("Request not found.");
  return loan;
}

export const myRequests = query({
  args: {},
  handler: async (ctx) => {
    const me = await currentUser(ctx);
    if (!me) return [];
    const loans = await ctx.db.query("loans").withIndex("by_borrower", (q) => q.eq("borrowerId", me._id)).order("desc").take(100);
    return Promise.all(loans.map((loan) => present(ctx, loan)));
  },
});

export const incoming = query({
  args: {},
  handler: async (ctx) => {
    const me = await currentUser(ctx);
    if (!me) return [];
    const loans = await ctx.db.query("loans").withIndex("by_lender", (q) => q.eq("lenderId", me._id)).order("desc").take(100);
    return Promise.all(loans.map((loan) => present(ctx, loan)));
  },
});

export const all = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").take(200);
    return Promise.all(loans.map((loan) => present(ctx, loan)));
  },
});

async function present(ctx: QueryCtx, loan: Doc<"loans">) {
  const [lender, borrower, events] = await Promise.all([
    ctx.db.get(loan.lenderId),
    ctx.db.get(loan.borrowerId),
    ctx.db.query("automationEvents").withIndex("by_loan", (q) => q.eq("loanId", loan._id)).order("desc").take(5),
  ]);
  return {
    _id: loan._id,
    _creationTime: loan._creationTime,
    toolName: loan.toolName,
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    overdue: loan.status === "approved" && loan.endDate < today(),
    lenderName: lender?.name ?? "Neighbour",
    lenderImage: lender?.imageUrl,
    borrowerName: borrower?.name ?? "Neighbour",
    borrowerImage: borrower?.imageUrl,
    activity: events.map((e) => ({ kind: e.kind, at: e.at })),
  };
}
