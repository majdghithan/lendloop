import { ConvexError } from "convex/values";
import type { UserIdentity } from "convex/server";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

// Admin comes from the `role` claim of the Clerk JWT template, which is filled
// from user.public_metadata.role. Public metadata can only be written from the
// Clerk dashboard or backend API, so a user cannot promote themselves.
export function isAdmin(identity: UserIdentity | null): boolean {
  return identity?.role === "admin";
}

export async function requireIdentity(ctx: QueryCtx | MutationCtx): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Please sign in first.");
  return identity;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<UserIdentity> {
  const identity = await requireIdentity(ctx);
  if (!isAdmin(identity)) throw new ConvexError("Admins only.");
  return identity;
}

// For queries: the signed-in user's row, or null if they have never written anything.
export async function currentUser(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await requireIdentity(ctx);
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

// For mutations: find or create the signed-in user's row, keeping the display name fresh.
export async function ensureUser(ctx: MutationCtx): Promise<Doc<"users">> {
  const identity = await requireIdentity(ctx);
  const name = displayName(identity);
  const imageUrl = identity.pictureUrl;
  const existing = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (existing) {
    if (existing.name !== name || existing.imageUrl !== imageUrl) await ctx.db.patch(existing._id, { name, imageUrl });
    return { ...existing, name, imageUrl };
  }
  const id = await ctx.db.insert("users", {
    tokenIdentifier: identity.tokenIdentifier,
    clerkUserId: identity.subject,
    name,
    imageUrl,
    trustedLender: false,
  });
  return (await ctx.db.get(id))!;
}

function displayName(identity: UserIdentity): string {
  return (identity.name || identity.givenName || "Neighbour").trim().slice(0, 60);
}
