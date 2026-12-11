import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declared here so a deploy fails early when one is missing.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    LENDLOOP_HMAC_SECRET: v.string(),
    N8N_REQUEST_WEBHOOK_URL: v.string(),
  },
});

export default app;
