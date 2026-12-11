import { describe, expect, test } from "vitest";
import { MAX_SKEW_SECONDS, sign, signedHeaders, verify, SIGNATURE_HEADER, TIMESTAMP_HEADER } from "./hmac";

const now = 1_800_000_000_000;
const ts = String(now / 1000);
const body = '{"loanId":"abc","kind":"reminder_sent"}';

describe("hmac", () => {
  test("a signature made with the secret verifies", async () => {
    const sig = await sign("s3cret", ts, body);
    expect(sig).toMatch(/^[0-9a-f]{64}$/);
    expect(await verify("s3cret", ts, sig, body, now)).toBe(true);
  });

  test("signedHeaders produces headers that verify", async () => {
    const h = await signedHeaders("s3cret", body, now);
    expect(await verify("s3cret", h[TIMESTAMP_HEADER], h[SIGNATURE_HEADER], body, now)).toBe(true);
  });

  test("tampered body, wrong secret or swapped timestamp fail", async () => {
    const sig = await sign("s3cret", ts, body);
    expect(await verify("s3cret", ts, sig, body.replace("abc", "abd"), now)).toBe(false);
    expect(await verify("other", ts, sig, body, now)).toBe(false);
    expect(await verify("s3cret", String(Number(ts) + 1), sig, body, now + 1000)).toBe(false);
  });

  test("stale or future timestamps are rejected (replay window)", async () => {
    const old = String(Number(ts) - MAX_SKEW_SECONDS - 1);
    expect(await verify("s3cret", old, await sign("s3cret", old, body), body, now)).toBe(false);
    const future = String(Number(ts) + MAX_SKEW_SECONDS + 1);
    expect(await verify("s3cret", future, await sign("s3cret", future, body), body, now)).toBe(false);
  });

  test("missing or malformed headers are rejected", async () => {
    const sig = await sign("s3cret", ts, body);
    expect(await verify("s3cret", null, sig, body, now)).toBe(false);
    expect(await verify("s3cret", ts, null, body, now)).toBe(false);
    expect(await verify("s3cret", "12abc", sig, body, now)).toBe(false);
    expect(await verify("s3cret", ts, sig.toUpperCase(), body, now)).toBe(false);
  });
});
