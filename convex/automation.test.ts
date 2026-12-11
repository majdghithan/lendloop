import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { signedHeaders, verify } from "./lib/hmac";
import { day, SECRET, setup } from "./test.setup";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

async function overdueLoan() {
  const ctx = setup();
  const { loanId, toolId } = await ctx.t.run(async (db) => {
    const lender = await db.db.insert("users", { tokenIdentifier: "l", clerkUserId: "user_l", name: "Lina", trustedLender: false });
    const borrower = await db.db.insert("users", { tokenIdentifier: "b", clerkUserId: "user_b", name: "Omar", trustedLender: false });
    const toolId = await db.db.insert("tools", { ownerId: lender, name: "Drill", category: "power_tools", condition: "good", description: "" });
    const loanId = await db.db.insert("loans", {
      toolId, toolName: "Drill", lenderId: lender, borrowerId: borrower,
      startDate: day(-5), endDate: day(-2), status: "approved",
    });
    return { loanId, toolId };
  });
  return { ...ctx, loanId, toolId };
}

async function signedFetch(t: ReturnType<typeof setup>["t"], path: string, body = "", method = "POST") {
  return t.fetch(path, { method, headers: await signedHeaders(SECRET, body), body: method === "GET" ? undefined : body });
}

describe("n8n -> Convex endpoints", () => {
  test("unsigned or wrongly signed requests get 401", async () => {
    const { t } = setup();
    expect((await t.fetch("/n8n/overdue-loans", { method: "GET" })).status).toBe(401);
    const res = await t.fetch("/n8n/automation-events", {
      method: "POST",
      headers: await signedHeaders("wrong-secret", "{}"),
      body: "{}",
    });
    expect(res.status).toBe(401);
  });

  test("overdue loans come back with minimal fields and today's idempotency key", async () => {
    const { t, loanId } = await overdueLoan();
    const res = await signedFetch(t, "/n8n/overdue-loans", "", "GET");
    expect(res.status).toBe(200);
    const { day: today, loans } = await res.json();
    expect(loans).toEqual([
      {
        loanId,
        idempotencyKey: `reminder:${loanId}:${today}`,
        borrower: { clerkUserId: "user_b", name: "Omar" },
        toolName: "Drill",
        endDate: day(-2),
        daysOverdue: 2,
      },
    ]);
  });

  test("reminder write-back is idempotent and stops repeat reminders that day", async () => {
    const { t, loanId } = await overdueLoan();
    const { loans } = await (await signedFetch(t, "/n8n/overdue-loans", "", "GET")).json();
    const write = (kind: string) =>
      signedFetch(t, "/n8n/automation-events", JSON.stringify({ loanId, kind, idempotencyKey: loans[0].idempotencyKey }));

    expect(await (await write("reminder_failed")).json()).toEqual({ result: "created" });
    // A failure does not suppress the loan, so a retry can still remind.
    expect((await (await signedFetch(t, "/n8n/overdue-loans", "", "GET")).json()).loans).toHaveLength(1);

    expect(await (await write("reminder_sent")).json()).toEqual({ result: "updated" });
    expect(await (await write("reminder_sent")).json()).toEqual({ result: "duplicate" });
    expect(await (await write("reminder_failed")).json()).toEqual({ result: "duplicate" });

    const rows = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe("reminder_sent");
    expect((await (await signedFetch(t, "/n8n/overdue-loans", "", "GET")).json()).loans).toEqual([]);
  });

  test("keys that don't belong to the loan, and malformed bodies, are refused", async () => {
    const { t, loanId } = await overdueLoan();
    const post = (body: unknown) => signedFetch(t, "/n8n/automation-events", JSON.stringify(body));
    expect((await post({ loanId, kind: "reminder_sent", idempotencyKey: "reminder:someoneelse:2026-01-01" })).status).toBe(422);
    expect((await post({ loanId: "nope", kind: "reminder_sent", idempotencyKey: "x" })).status).toBe(422);
    expect((await post({ loanId, kind: "delete_everything", idempotencyKey: "x" })).status).toBe(400);
    expect((await signedFetch(t, "/n8n/automation-events", "not json")).status).toBe(400);
  });
});

describe("Convex -> n8n notifications", () => {
  test("a new request sends one signed, minimal payload to the lender", async () => {
    const { t, alice, bob } = setup();
    const sent: { headers: Headers; body: string }[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      sent.push({ headers: new Headers(init.headers), body: init.body as string });
      return new Response("ok");
    });
    const toolId = await alice.mutation(api.tools.create, { name: "Tent", category: "camping", condition: "good", description: "" });
    const loanId = await bob.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(sent).toHaveLength(1);
    const { headers, body } = sent[0];
    expect(await verify(SECRET, headers.get("x-lendloop-timestamp"), headers.get("x-lendloop-signature"), body)).toBe(true);
    expect(JSON.parse(body)).toEqual({
      eventId: `requested:${loanId}`,
      event: "requested",
      loanId,
      recipient: { clerkUserId: "user_alice", name: "Alice" },
      toolName: "Tent",
      startDate: day(1),
      endDate: day(2),
    });
  });

  test("when n8n stays down, retries then records a visible failure", async () => {
    const { t, alice, bob } = setup();
    const fetchMock = vi.fn(async () => new Response("down", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const toolId = await alice.mutation(api.tools.create, { name: "Tent", category: "camping", condition: "good", description: "" });
    await bob.mutation(api.loans.request, { toolId, startDate: day(1), endDate: day(2) });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).toHaveBeenCalledTimes(5);
    const [loan] = await bob.query(api.loans.myRequests, {});
    expect(loan.activity.map((a) => a.kind)).toEqual(["notification_failed"]);
  });
});

test("seed data is internal only", async () => {
  const { t } = setup();
  const { overdueLoanId } = await t.mutation(internal.seed.demo, {});
  expect(overdueLoanId).toBeTruthy();
});
