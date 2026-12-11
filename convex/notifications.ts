import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { currentUser, ensureUser } from "./lib/auth";

// The signed-in user's latest notifications and how many are unread.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await currentUser(ctx);
    if (!me) return { items: [], unread: 0 };
    const items = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", me._id)).order("desc").take(20);
    return {
      items: items.map(({ _id, _creationTime, event, title, body, read }) => ({ _id, _creationTime, event, title, body, read })),
      unread: items.filter((n) => !n.read).length,
    };
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await ensureUser(ctx);
    const unread = await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", me._id)).filter((q) => q.eq(q.field("read"), false)).take(100);
    for (const n of unread) await ctx.db.patch(n._id, { read: true });
  },
});

export const markRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, { notificationId }) => {
    const me = await ensureUser(ctx);
    const n = await ctx.db.get(notificationId);
    if (!n || n.userId !== me._id) throw new ConvexError("Notification not found.");
    await ctx.db.patch(notificationId, { read: true });
  },
});
