import { beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import { day, setup } from "./test.setup";

// Fake timers keep the scheduled n8n notifications from running in these tests.
beforeEach(() => {
  vi.useFakeTimers();
});

const drill = { name: "Drill", category: "power_tools", condition: "good", description: "" } as const;

describe("listings", () => {
  test("signed-out users can't write, and see only name and category", async () => {
    const { t, alice } = setup();
    await expect(t.mutation(api.tools.create, drill)).rejects.toThrow(/sign in/i);
    await alice.mutation(api.tools.create, drill);
    expect(await t.query(api.tools.publicList, {})).toEqual([{ name: "Drill", category: "power_tools" }]);
    await expect(t.query(api.tools.list, { paginationOpts: { numItems: 20, cursor: null } })).rejects.toThrow(/sign in/i);
  });

  test("pickup locations are rounded to ~100 m and never shown publicly", async () => {
    const { t, alice, bob } = setup();
    await alice.mutation(api.tools.create, { ...drill, location: { lat: 31.9038462, lng: 35.2034219 } });
    const {
      page: [tool],
    } = await bob.query(api.tools.list, { paginationOpts: { numItems: 20, cursor: null } });
    expect(tool.location).toEqual({ lat: 31.904, lng: 35.203 });
    expect(await t.query(api.tools.publicList, {})).toEqual([{ name: "Drill", category: "power_tools" }]);
    await expect(alice.mutation(api.tools.create, { ...drill, location: { lat: 200, lng: 0 } })).rejects.toThrow(/location/);
  });

  test("only the owner can edit; owner or admin can remove", async () => {
    const { alice, bob, admin } = setup();
    const toolId = await alice.mutation(api.tools.create, drill);
    await expect(bob.mutation(api.tools.update, { toolId, ...drill, name: "Mine now" })).rejects.toThrow(/own listings/);
    await expect(admin.mutation(api.tools.update, { toolId, ...drill, name: "Admin edit" })).rejects.toThrow(/own listings/);
    await expect(bob.mutation(api.tools.remove, { toolId })).rejects.toThrow(/own listings/);
    await alice.mutation(api.tools.update, { toolId, ...drill, name: "Big drill" });

    const other = await alice.mutation(api.tools.create, drill);
    await alice.mutation(api.tools.remove, { toolId: other });
    await admin.mutation(api.tools.remove, { toolId });
    expect(await alice.query(api.tools.mine, {})).toEqual([]);
  });

  test("input is validated server-side", async () => {
    const { alice } = setup();
    await expect(alice.mutation(api.tools.create, { ...drill, name: " " })).rejects.toThrow(/Name/);
    await expect(
      alice.mutation(api.tools.create, { ...drill, category: "weapons" as never }),
    ).rejects.toThrow();
  });
});

describe("loans", () => {
  test("only the lender can approve, and nobody borrows their own tool", async () => {
    const { alice, bob } = setup();
    const toolId = await alice.mutation(api.tools.create, drill);
    await expect(
      alice.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) }),
    ).rejects.toThrow(/your own tool/);

    const loanId = await bob.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) });
    await expect(bob.mutation(api.loans.decide, { loanId, decision: "approved" })).rejects.toThrow(/not found/);
    await alice.mutation(api.loans.decide, { loanId, decision: "approved" });
    await expect(bob.mutation(api.loans.markReturned, { loanId })).rejects.toThrow(/not found/);
    await alice.mutation(api.loans.markReturned, { loanId });

    expect((await bob.query(api.loans.myRequests, {}))[0].status).toBe("returned");
    expect(await bob.query(api.loans.incoming, {})).toEqual([]);
  });

  test("overlapping loans can't both be approved", async () => {
    const { t, alice, bob } = setup();
    const carol = t.withIdentity({ subject: "user_carol", name: "Carol" });
    const toolId = await alice.mutation(api.tools.create, drill);
    const first = await bob.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(3) });
    const second = await carol.mutation(api.loans.request, { toolId, startDate: day(3), endDate: day(4) });
    await alice.mutation(api.loans.decide, { loanId: first, decision: "approved" });
    await expect(alice.mutation(api.loans.decide, { loanId: second, decision: "approved" })).rejects.toThrow(/already lent/);
  });

  test("bad date ranges are rejected", async () => {
    const { alice, bob } = setup();
    const toolId = await alice.mutation(api.tools.create, drill);
    const ask = (startDate: string, endDate: string) => bob.mutation(api.loans.request, { toolId, startDate, endDate });
    await expect(ask(day(-1), day(1))).rejects.toThrow(/past/);
    await expect(ask(day(3), day(1))).rejects.toThrow(/before/);
    await expect(ask(day(1), day(40))).rejects.toThrow(/at most/);
    await expect(ask("2026-02-30", "2026-03-01")).rejects.toThrow(/YYYY-MM-DD/);
  });
});

describe("admin", () => {
  test("only admins can see all loans and mark trusted lenders", async () => {
    const { alice, bob, admin } = setup();
    await alice.mutation(api.tools.create, drill);
    await expect(bob.query(api.loans.all, {})).rejects.toThrow(/Admins only/);
    await expect(bob.query(api.users.lenders, {})).rejects.toThrow(/Admins only/);

    const [lender] = await admin.query(api.users.lenders, {});
    await expect(bob.mutation(api.users.setTrusted, { userId: lender._id, trusted: true })).rejects.toThrow(/Admins only/);
    await admin.mutation(api.users.setTrusted, { userId: lender._id, trusted: true });

    const {
      page: [tool],
    } = await bob.query(api.tools.list, { paginationOpts: { numItems: 20, cursor: null } });
    expect(tool.owner).toEqual({ name: "Alice", trustedLender: true });
    expect(await alice.query(api.users.me, {})).toEqual({ isAdmin: false, trustedLender: true });
  });

  test("a role claim other than exactly 'admin' grants nothing", async () => {
    const { t } = setup();
    const sneaky = t.withIdentity({ subject: "user_x", role: "Admin " });
    await expect(sneaky.query(api.loans.all, {})).rejects.toThrow(/Admins only/);
  });
});

describe("in-app notifications", () => {
  test("a request notifies the lender only, and only they can mark it read", async () => {
    const { alice, bob } = setup();
    const toolId = await alice.mutation(api.tools.create, drill);
    const loanId = await bob.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) });

    const inbox = await alice.query(api.notifications.mine, {});
    expect(inbox.unread).toBe(1);
    expect(inbox.items[0].title).toMatch(/wants to borrow your Drill/);
    expect((await bob.query(api.notifications.mine, {})).unread).toBe(0);

    await expect(bob.mutation(api.notifications.markRead, { notificationId: inbox.items[0]._id })).rejects.toThrow(/not found/);
    await alice.mutation(api.notifications.markAllRead, {});
    expect((await alice.query(api.notifications.mine, {})).unread).toBe(0);

    await alice.mutation(api.loans.decide, { loanId, decision: "approved" });
    expect((await bob.query(api.notifications.mine, {})).items[0].title).toMatch(/approved your request/);
  });
});
