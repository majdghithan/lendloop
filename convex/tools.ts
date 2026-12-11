import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { currentUser, ensureUser, isAdmin, requireIdentity } from "./lib/auth";
import { today } from "./lib/dates";
import { roundLocation, vCategory, vCondition, vLocation } from "./model";
import { notifyLoanEvent } from "./notify";

const LIST_LIMIT = 200;

async function isOnLoan(ctx: QueryCtx, toolId: Id<"tools">, day: string) {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
  // An approved loan counts once it has started, until the lender marks it returned.
  return approved.some((loan) => loan.startDate <= day);
}

// Public, no auth: only name and category of tools that are available right now.
export const publicList = query({
  args: {},
  handler: async (ctx) => {
    const day = today();
    const tools = await ctx.db.query("tools").order("desc").take(LIST_LIMIT);
    const result = [];
    for (const tool of tools) {
      if (await isOnLoan(ctx, tool._id, day)) continue;
      result.push({ name: tool.name, category: tool.category });
    }
    return result;
  },
});

// Paginated, newest first. The client loads more with usePaginatedQuery.
export const list = query({
  args: { category: v.optional(vCategory), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { category, paginationOpts }) => {
    const me = await currentUser(ctx);
    const day = today();
    const result = await (category
      ? ctx.db.query("tools").withIndex("by_category", (q) => q.eq("category", category))
      : ctx.db.query("tools")
    )
      .order("desc")
      .paginate(paginationOpts);
    const page = await Promise.all(
      result.page.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        return {
          ...withoutOwner(tool),
          available: !(await isOnLoan(ctx, tool._id, day)),
          isMine: me?._id === tool.ownerId,
          // Only a first name and the trust badge; nothing that identifies or locates the lender.
          owner: { name: owner?.name ?? "Neighbour", imageUrl: owner?.imageUrl, trustedLender: owner?.trustedLender ?? false },
        };
      }),
    );
    return { ...result, page };
  },
});

// Tool count per category, for the category tiles.
// ponytail: reads up to LIST_LIMIT rows; switch to the Convex aggregate component if listings grow past that.
export const categoryCounts = query({
  args: {},
  handler: async (ctx) => {
    await requireIdentity(ctx);
    const counts: Partial<Record<Doc<"tools">["category"], number>> = {};
    for (const tool of await ctx.db.query("tools").take(LIST_LIMIT)) counts[tool.category] = (counts[tool.category] ?? 0) + 1;
    return counts;
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await currentUser(ctx);
    if (!me) return [];
    const day = today();
    const tools = await ctx.db.query("tools").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).order("desc").collect();
    return Promise.all(
      tools.map(async (tool) => ({ ...withoutOwner(tool), available: !(await isOnLoan(ctx, tool._id, day)) })),
    );
  },
});

const toolFields = {
  name: v.string(),
  category: vCategory,
  condition: vCondition,
  description: v.string(),
  location: v.optional(vLocation),
};

function clean(fields: { name: string; description: string; location?: { lat: number; lng: number } }) {
  const name = fields.name.trim();
  const description = fields.description.trim();
  if (name.length < 2 || name.length > 80) throw new ConvexError("Name must be 2 to 80 characters.");
  if (description.length > 500) throw new ConvexError("Description must be at most 500 characters.");
  let location;
  try {
    location = fields.location && roundLocation(fields.location);
  } catch {
    throw new ConvexError("That pickup location is not valid.");
  }
  return { name, description, location };
}

export const create = mutation({
  args: toolFields,
  handler: async (ctx, args) => {
    const me = await ensureUser(ctx);
    return ctx.db.insert("tools", { ...args, ...clean(args), ownerId: me._id });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...toolFields },
  handler: async (ctx, { toolId, ...fields }) => {
    const me = await ensureUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new ConvexError("Listing not found.");
    if (tool.ownerId !== me._id) throw new ConvexError("You can only edit your own listings.");
    await ctx.db.patch(toolId, { ...fields, ...clean(fields) });
  },
});

// Owners can remove their own listing; admins can remove any listing.
export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const identity = await requireIdentity(ctx);
    const admin = isAdmin(identity);
    const me = await ensureUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new ConvexError("Listing not found.");
    if (tool.ownerId !== me._id && !admin) throw new ConvexError("You can only remove your own listings.");

    const open = await ctx.db
      .query("loans")
      .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
      .first();
    if (open && !admin) throw new ConvexError("This tool is lent out. Mark it returned before removing it.");

    const pending = await ctx.db
      .query("loans")
      .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "pending"))
      .collect();
    for (const loan of pending) {
      await ctx.db.patch(loan._id, { status: "declined" });
      await notifyLoanEvent(ctx, loan._id, "declined");
    }
    await ctx.db.delete(toolId);
  },
});

// The owner's user id never leaves the backend.
function withoutOwner(tool: Doc<"tools">) {
  const { _id, _creationTime, name, category, condition, description, location } = tool;
  return { _id, _creationTime, name, category, condition, description, location };
}
