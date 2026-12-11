import { internalMutation } from "./_generated/server";
import { today } from "./lib/dates";

// Demo data for local testing of the n8n workflows: `npx convex run seed:demo`.
// Internal only, so it can't be called from a browser.
export const demo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const user = (name: string) =>
      ctx.db.insert("users", {
        tokenIdentifier: `demo|${name}`,
        clerkUserId: `demo_${name.toLowerCase()}`,
        name,
        trustedLender: false,
      });
    const lina = await user("Lina");
    const omar = await user("Omar");

    const drill = await ctx.db.insert("tools", {
      ownerId: lina,
      name: "Cordless drill",
      category: "power_tools",
      condition: "good",
      description: "18V with two batteries.",
    });
    await ctx.db.insert("tools", {
      ownerId: lina,
      name: "Two-person tent",
      category: "camping",
      condition: "fair",
      description: "Waterproof, a bit faded.",
    });

    const day = (offset: number) => today(Date.now() + offset * 86_400_000);
    const overdue = await ctx.db.insert("loans", {
      toolId: drill,
      toolName: "Cordless drill",
      lenderId: lina,
      borrowerId: omar,
      startDate: day(-7),
      endDate: day(-2),
      status: "approved",
    });
    return { overdueLoanId: overdue };
  },
});
