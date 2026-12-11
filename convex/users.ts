import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { currentUser, isAdmin, requireAdmin } from "./lib/auth";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await currentUser(ctx);
    return { isAdmin: isAdmin(identity), trustedLender: user?.trustedLender ?? false };
  },
});

// Admin: everyone who has listed at least one tool, with their trusted flag.
export const lenders = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    // ponytail: full scans of users and tools, fine for a neighbourhood. Paginate past a few thousand rows.
    const users = await ctx.db.query("users").take(1000);
    const result = [];
    for (const user of users) {
      const tools = await ctx.db
        .query("tools")
        .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
        .take(100);
      if (tools.length === 0) continue;
      result.push({ _id: user._id, name: user.name, imageUrl: user.imageUrl, trustedLender: user.trustedLender, toolCount: tools.length });
    }
    return result;
  },
});

export const setTrusted = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  handler: async (ctx, { userId, trusted }) => {
    await requireAdmin(ctx);
    if (!(await ctx.db.get(userId))) throw new ConvexError("User not found.");
    await ctx.db.patch(userId, { trustedLender: trusted });
  },
});
