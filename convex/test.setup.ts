/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import schema from "./schema";

export const modules = import.meta.glob(["./**/*.*s", "!./**/*.*.*s"]);

export const SECRET = "test-secret";

export function setup() {
  process.env.LENDLOOP_HMAC_SECRET = SECRET;
  process.env.N8N_REQUEST_WEBHOOK_URL = "https://n8n.test/webhook/lendloop-request";
  const t = convexTest(schema, modules);
  return {
    t,
    alice: t.withIdentity({ subject: "user_alice", name: "Alice" }),
    bob: t.withIdentity({ subject: "user_bob", name: "Bob" }),
    admin: t.withIdentity({ subject: "user_admin", name: "Ada", role: "admin" }),
  };
}

export const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
