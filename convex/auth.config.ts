import { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

export default {
  providers: [
    {
      // Clerk Frontend API URL, e.g. https://verb-noun-00.clerk.accounts.dev
      domain: env.CLERK_JWT_ISSUER_DOMAIN,
      // Matches the `aud` claim of the Clerk JWT template named "convex".
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
