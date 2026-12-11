import { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { env, httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { today } from "./lib/dates";
import { SIGNATURE_HEADER, TIMESTAMP_HEADER, verify } from "./lib/hmac";
import { AUTOMATION_KINDS, type AutomationKind } from "./model";

const http = httpRouter();

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

// Returns the raw body if the request is signed by n8n within the replay window, else null.
async function verifiedBody(request: Request): Promise<string | null> {
  const body = await request.text();
  const ok = await verify(
    env.LENDLOOP_HMAC_SECRET,
    request.headers.get(TIMESTAMP_HEADER),
    request.headers.get(SIGNATURE_HEADER),
    body,
  );
  return ok ? body : null;
}

// Used by the daily overdue-reminders workflow. The signed body is empty.
http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    if ((await verifiedBody(request)) === null) return json({ error: "invalid signature" }, 401);
    const day = today();
    const loans = await ctx.runQuery(internal.automation.overdueLoans, { day });
    return json({ day, loans });
  }),
});

// Write-back from both workflows: "notification sent", "reminder sent", and their failures.
http.route({
  path: "/n8n/automation-events",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await verifiedBody(request);
    if (body === null) return json({ error: "invalid signature" }, 401);

    let input: { loanId?: unknown; kind?: unknown; idempotencyKey?: unknown; detail?: unknown };
    try {
      input = JSON.parse(body);
    } catch {
      return json({ error: "body must be JSON" }, 400);
    }
    const { loanId, kind, idempotencyKey, detail } = input;
    if (
      typeof loanId !== "string" ||
      typeof idempotencyKey !== "string" ||
      idempotencyKey.length > 200 ||
      !AUTOMATION_KINDS.includes(kind as AutomationKind) ||
      (detail !== undefined && typeof detail !== "string")
    ) {
      return json({ error: "expected { loanId, kind, idempotencyKey, detail? }" }, 400);
    }

    try {
      const result = await ctx.runMutation(internal.automation.record, {
        loanId,
        kind: kind as AutomationKind,
        idempotencyKey,
        detail,
      });
      return json({ result });
    } catch (e) {
      if (e instanceof ConvexError) return json({ error: e.data }, 422);
      throw e;
    }
  }),
});

export default http;
