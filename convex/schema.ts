import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { vAutomationKind, vCategory, vCondition, vLoanStatus } from "./model";

export default defineSchema({
  // Created on a user's first write. No email or other contact details are stored.
  users: defineTable({
    tokenIdentifier: v.string(),
    clerkUserId: v.string(),
    name: v.string(),
    trustedLender: v.boolean(),
  }).index("by_token", ["tokenIdentifier"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: vCategory,
    condition: vCondition,
    description: v.string(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"]),

  // A borrow request and, once approved, the loan itself.
  loans: defineTable({
    toolId: v.id("tools"),
    // Snapshot so the loan history still reads well if the listing is removed.
    toolName: v.string(),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(), // YYYY-MM-DD
    endDate: v.string(), // YYYY-MM-DD, inclusive
    status: vLoanStatus,
  })
    .index("by_tool_status", ["toolId", "status"])
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_status_end", ["status", "endDate"]),

  // What the n8n workflows did for a loan. idempotencyKey is unique per action.
  automationEvents: defineTable({
    loanId: v.id("loans"),
    kind: vAutomationKind,
    idempotencyKey: v.string(),
    detail: v.optional(v.string()),
    at: v.number(), // when it last changed (a failure later retried successfully moves this)
  })
    .index("by_key", ["idempotencyKey"])
    .index("by_loan", ["loanId"]),
});
