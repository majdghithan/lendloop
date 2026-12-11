import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { today } from "./lib/dates";
import { inAppText } from "./notify";
import type { Category, Condition, LoanStatus } from "./model";

// Demo data: `npm run seed` (or `npx convex run seed:demo`).
// Internal only, so it can't be called from a browser. Running it again replaces the
// previous demo data; real users' own tools and loans are left alone.
//
// Pass your Clerk user id to also get something to click on as yourself:
//   npx convex run seed:demo '{"clerkUserId": "user_..."}'
// (sign in and list one tool first, so your user row exists).

const NEIGHBOURS = [
  { key: "lina", name: "Lina", trusted: true },
  { key: "omar", name: "Omar", trusted: false },
  { key: "sara", name: "Sara", trusted: true },
  { key: "karim", name: "Karim", trusted: false },
  { key: "maya", name: "Maya", trusted: false },
  { key: "yusuf", name: "Yusuf", trusted: false },
] as const;
type Neighbour = (typeof NEIGHBOURS)[number]["key"];

// Pickup spots are spread around central Ramallah, already rounded to ~100 m.
const TOOLS: { owner: Neighbour; name: string; category: Category; condition: Condition; description: string; at: [number, number] }[] = [
  { owner: "lina", name: "Cordless drill", category: "power_tools", condition: "good", description: "18V with two batteries and a set of bits.", at: [31.904, 35.204] },
  { owner: "lina", name: "Two-person tent", category: "camping", condition: "fair", description: "Waterproof, a bit faded. Pegs included.", at: [31.904, 35.205] },
  { owner: "omar", name: "Pressure washer", category: "cleaning", condition: "good", description: "Great for patios and cars. Hose is 8 m.", at: [31.899, 35.211] },
  { owner: "sara", name: "Stand mixer", category: "kitchen", condition: "new", description: "5 L bowl, whisk, dough hook and paddle.", at: [31.907, 35.198] },
  { owner: "sara", name: "Socket wrench set", category: "hand_tools", condition: "good", description: "52 pieces in a hard case.", at: [31.907, 35.199] },
  { owner: "karim", name: "Garden tool kit", category: "garden", condition: "good", description: "Trowel, fork, pruner and gloves.", at: [31.896, 35.202] },
  { owner: "karim", name: "Tennis rackets (pair)", category: "sports", condition: "fair", description: "Two rackets and a tube of balls.", at: [31.896, 35.203] },
  { owner: "maya", name: "Hedge trimmer", category: "garden", condition: "good", description: "Electric, 55 cm blade.", at: [31.91, 35.209] },
  { owner: "maya", name: "Camping stove", category: "camping", condition: "new", description: "Single burner, gas canister not included.", at: [31.91, 35.21] },
  { owner: "yusuf", name: "Jigsaw", category: "power_tools", condition: "fair", description: "Corded, with three blades.", at: [31.901, 35.215] },
  { owner: "yusuf", name: "Toolbox with basics", category: "other", condition: "good", description: "Hammer, screwdrivers, tape and level.", at: [31.902, 35.216] },
  { owner: "omar", name: "Carpet cleaner", category: "cleaning", condition: "good", description: "Spot cleaner, easy to carry.", at: [31.898, 35.21] },
];

// [tool, borrower, start offset, end offset, status]
const LOANS: [string, Neighbour, number, number, LoanStatus][] = [
  ["Cordless drill", "omar", -7, -2, "approved"], // overdue: the n8n reminder workflow picks this one up
  ["Pressure washer", "sara", -1, 2, "approved"],
  ["Stand mixer", "maya", 2, 3, "pending"],
  ["Garden tool kit", "lina", 1, 4, "pending"],
  ["Jigsaw", "karim", -10, -8, "returned"],
  ["Hedge trimmer", "yusuf", 3, 5, "declined"],
];

export const demo = internalMutation({
  args: { clerkUserId: v.optional(v.string()) },
  handler: async (ctx, { clerkUserId }) => {
    await clearDemo(ctx);
    const day = (offset: number) => today(Date.now() + offset * 86_400_000);

    const users = {} as Record<Neighbour, Id<"users">>;
    for (const n of NEIGHBOURS) {
      users[n.key] = await ctx.db.insert("users", {
        tokenIdentifier: `demo|${n.key}`,
        clerkUserId: `demo_${n.key}`,
        name: n.name,
        imageUrl: `/images/avatars/${n.key}.jpg`,
        trustedLender: n.trusted,
      });
    }

    const tools: Record<string, Id<"tools">> = {};
    for (const t of TOOLS) {
      tools[t.name] = await ctx.db.insert("tools", {
        ownerId: users[t.owner],
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        location: { lat: t.at[0], lng: t.at[1] },
      });
    }

    let overdueLoanId: Id<"loans"> | null = null;
    for (const [toolName, borrower, from, to, status] of LOANS) {
      const tool = TOOLS.find((t) => t.name === toolName)!;
      const loanId = await ctx.db.insert("loans", {
        toolId: tools[toolName],
        toolName,
        lenderId: users[tool.owner],
        borrowerId: users[borrower],
        startDate: day(from),
        endDate: day(to),
        status,
      });
      if (status === "approved" && to < 0) overdueLoanId = loanId;
    }

    // Optional: give a real account incoming requests, a loan and a few notifications.
    let you = null;
    if (clerkUserId) {
      const me = await ctx.db
        .query("users")
        .filter((q) => q.eq(q.field("clerkUserId"), clerkUserId))
        .first();
      if (!me) throw new Error("No LendLoop user with that Clerk id yet. Sign in and list a tool first.");
      const mine = await ctx.db.query("tools").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).first();
      const seeded: Id<"loans">[] = [];
      const add = async (loan: { toolId: Id<"tools">; toolName: string; lenderId: Id<"users">; borrowerId: Id<"users">; from: number; to: number; status: LoanStatus }, event: "requested" | "approved", recipient: Id<"users">, lender: string, borrower: string, read: boolean) => {
        const loanId = await ctx.db.insert("loans", { toolId: loan.toolId, toolName: loan.toolName, lenderId: loan.lenderId, borrowerId: loan.borrowerId, startDate: day(loan.from), endDate: day(loan.to), status: loan.status });
        const text = inAppText(event, loan.toolName, lender, borrower);
        await ctx.db.insert("notifications", { userId: recipient, loanId, event, ...text, body: `${text.body} (${day(loan.from)} to ${day(loan.to)})`, read });
        seeded.push(loanId);
      };
      if (mine) {
        await add({ toolId: mine._id, toolName: mine.name, lenderId: me._id, borrowerId: users.yusuf, from: 1, to: 2, status: "pending" }, "requested", me._id, me.name, "Yusuf", false);
        await add({ toolId: mine._id, toolName: mine.name, lenderId: me._id, borrowerId: users.maya, from: 5, to: 6, status: "pending" }, "requested", me._id, me.name, "Maya", false);
      }
      await add({ toolId: tools["Socket wrench set"], toolName: "Socket wrench set", lenderId: users.sara, borrowerId: me._id, from: 0, to: 3, status: "approved" }, "approved", me._id, "Sara", me.name, false);
      await add({ toolId: tools["Camping stove"], toolName: "Camping stove", lenderId: users.maya, borrowerId: me._id, from: 7, to: 9, status: "approved" }, "approved", me._id, "Maya", me.name, true);
      you = { loans: seeded.length };
    }

    return { neighbours: NEIGHBOURS.length, tools: TOOLS.length, loans: LOANS.length, overdueLoanId, you };
  },
});

// Removes everything that belongs to demo users, plus anything real users had with them.
async function clearDemo(ctx: MutationCtx) {
  const demoUsers = (await ctx.db.query("users").collect()).filter((u) => u.tokenIdentifier.startsWith("demo|"));
  const ids = new Set(demoUsers.map((u) => u._id));
  for (const loan of await ctx.db.query("loans").collect()) {
    if (!ids.has(loan.lenderId) && !ids.has(loan.borrowerId)) continue;
    for (const e of await ctx.db.query("automationEvents").withIndex("by_loan", (q) => q.eq("loanId", loan._id)).collect()) await ctx.db.delete(e._id);
    for (const n of await ctx.db.query("notifications").collect()) if (n.loanId === loan._id) await ctx.db.delete(n._id);
    await ctx.db.delete(loan._id);
  }
  for (const user of demoUsers) {
    for (const tool of await ctx.db.query("tools").withIndex("by_owner", (q) => q.eq("ownerId", user._id)).collect()) await ctx.db.delete(tool._id);
    await ctx.db.delete(user._id);
  }
}
