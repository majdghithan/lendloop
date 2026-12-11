# LendLoop

**Borrow what you need. Lend what you don't.**

LendLoop is a small tool library for a neighbourhood. People list the tools they own, others ask to borrow
them for a date range, the owner approves or declines and later marks the tool as returned. Two n8n
workflows sit next to the app: one tells people when a request changes, the other chases overdue loans
every morning.

- **Next.js 16** (App Router, TypeScript, Tailwind 4, shadcn/ui)
- **Clerk** for sign-in
- **Convex** for data, backend logic and authorisation
- **n8n** (self-hosted with Docker) for the two workflows plus an error handler

## Quick start

Already have the env files (`.env.local` and `n8n/.env`)? Then:

```bash
npm install
npx convex dev            # terminal 1: syncs the backend
npm run dev               # terminal 2: http://localhost:3000
npm run seed              # once: 6 neighbours, 12 tools around Ramallah, loans in every state
```

Then sign in, list one tool, and run the seed again with your Clerk user id. That gives your own account
incoming requests, an approved loan and unread notifications to click through:

```bash
npx convex run seed:demo '{"clerkUserId": "user_..."}'
```

Starting from nothing? Follow [Local setup](#local-setup) below (about 10 minutes).

---

## Contents

1. [What you can do](#what-you-can-do)
2. [Local setup](#local-setup)
3. [Environment variables](#environment-variables)
4. [Architecture](#architecture)
5. [Security and data minimisation](#security-and-data-minimisation)
6. [Integration reliability](#integration-reliability)
7. [Tests](#tests)
8. [What I'd change for production](#what-id-change-for-production)

---

## What you can do

**Signed out** (`/`): see the name and category of every tool that is available right now, and a
"Sign in to lend or borrow" button that opens Clerk.

**Signed in:**

| Page | What it does |
| --- | --- |
| `/tools` | Photo category tiles to filter, then every listing as a photo card with availability, condition, the lender's photo and name, and a Trusted Lender badge. **Map view** shows pickup spots; **Sort by distance** uses your location. Request a tool by picking dates on a calendar. |
| `/listings` | List a tool (name, category, condition, short description, **pickup spot on a map**), edit it, delete it. |
| `/requests` | Your borrow requests and their status, plus automation activity ("Reminder sent 2 days ago"). |
| `/incoming` | Requests on your tools: approve, decline, mark returned. Same activity line. |
| `/admin` | Admins only: mark lenders as Trusted Lender and see all loans. Admins also get a "Remove listing" button on `/tools`. |

**Arabic and English:** a language switch in every header turns the whole app into Arabic with a
right-to-left layout (Tajawal for Arabic text, Geist for Latin). Translations live in
`src/lib/i18n.tsx`, keyed by the English text, so a missing translation falls back to English.

**Everywhere:** a notification bell (requests, approvals, declines, returns, with an unread count) and
a **Get the app** button. LendLoop is an installable PWA, and it offers to install itself once on first visit.

A tool is **on loan** from the start date of an approved loan until the lender marks it returned. An
approved loan past its end date is **overdue**.

---

## Local setup

You need Node 20+, Docker, a Clerk account and a Convex account.

### 1. Install

```bash
npm install
```

### 2. Clerk

1. Create an application in the [Clerk dashboard](https://dashboard.clerk.com).
2. Link it and pull the dev keys into `.env.local` (nothing is printed):

   ```bash
   npx clerk@latest auth login
   npx clerk@latest link --app <your app_id>
   npx clerk@latest env pull --file .env.local
   ```

3. Create a JWT template named **`convex`**. Convex checks its `aud`, and the `role` claim is how admins
   are recognised (see [Admin role](#admin-role)). Either in the dashboard (**Configure > JWT templates >
   New template > Convex**, then add the `name`, `role` and `picture` claims) or with the CLI:

   ```bash
   npx clerk@latest api /jwt_templates -X POST --yes -d '{
     "name": "convex",
     "lifetime": 60,
     "claims": {
       "aud": "convex",
       "name": "{{user.first_name}}",
       "role": "{{user.public_metadata.role}}",
       "picture": "{{user.image_url}}"
     }
   }'
   ```

### 3. Convex

```bash
npx convex login
npx convex dev --once --configure new --team <your-team> --project lendloop --dev-deployment cloud
```

That writes `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL` to
`.env.local`. Now set the deployment's own variables. The first push fails until all three exist,
because they are declared in `convex/convex.config.ts`.

```bash
# Your Clerk Frontend API URL (Clerk dashboard > API keys), e.g. https://verb-noun-00.clerk.accounts.dev
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-instance>.clerk.accounts.dev

# Shared HMAC secret, generated and stored without ever being printed
npx convex env set LENDLOOP_HMAC_SECRET "$(openssl rand -hex 32)" > /dev/null

# Where Convex sends request notifications. Fill in the real URL in step 4.
npx convex env set N8N_REQUEST_WEBHOOK_URL https://example.invalid/webhook/lendloop-request

npx convex dev   # keep this running: it pushes functions on every save
```

### 4. n8n

```bash
# Create n8n/.env (see n8n/.env.example) without printing any secret:
umask 077
{
  echo "N8N_ENCRYPTION_KEY=$(openssl rand -hex 32)"
  echo "LENDLOOP_HMAC_SECRET=$(npx convex env get LENDLOOP_HMAC_SECRET)"
  echo "LENDLOOP_CONVEX_SITE_URL=$(grep NEXT_PUBLIC_CONVEX_SITE_URL .env.local | cut -d= -f2)"
} > n8n/.env

docker compose -f n8n/docker-compose.yml --profile tunnel up -d
```

Import and publish the three workflows (the files are mounted read-only at `/workflows`):

```bash
docker compose -f n8n/docker-compose.yml exec n8n n8n import:workflow --separate --input=/workflows
for id in lendloopErrors01 lendloopNotify01 lendloopRemind01; do
  docker compose -f n8n/docker-compose.yml exec n8n n8n publish:workflow --id=$id
done
docker compose -f n8n/docker-compose.yml restart n8n
```

Point Convex at the tunnel so it can reach the webhook:

```bash
TUNNEL=$(docker compose -f n8n/docker-compose.yml logs tunnel | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -1)
npx convex env set N8N_REQUEST_WEBHOOK_URL "$TUNNEL/webhook/lendloop-request"
```

The n8n editor is at <http://localhost:5678> (it asks you to create a local owner account the first
time). Open **LendLoop - Overdue reminders** and press **Execute workflow** to run it now instead of
waiting for 08:00 UTC.

**Why a tunnel?** A Convex cloud deployment cannot reach `localhost`, so Convex to n8n needs a public
URL. n8n to Convex already works because Convex HTTP actions are public HTTPS. The options were n8n
Cloud (another account), a self-hosted Convex backend on the same machine (works, but then the app
isn't using the deployment you would ship), or a tunnel. A Cloudflare quick tunnel is one optional
service in the compose file, needs no account, and keeps the real cloud deployment in the loop. The
catch: its URL changes every time the container restarts, so re-run the `convex env set` line above.
While n8n is unreachable, Convex retries and then marks the notification as failed on the loan, so
nothing is lost silently.

### 5. Run the app

```bash
npm run dev    # http://localhost:3000
```

Load the demo data: six neighbours with profile photos, twelve tools spread around Ramallah, and loans in
every state, including one overdue loan for the reminder workflow. Running it again replaces the
previous demo data and leaves real users' own tools alone.

```bash
npm run seed
# or, to also give your own account requests, a loan and notifications to look at:
npx convex run seed:demo '{"clerkUserId": "user_..."}'
```

### Admin role

Admin is the `role` claim in the `convex` JWT template, filled from the user's Clerk **public
metadata**. To make yourself admin, in the Clerk dashboard open **Users > (you) > Metadata > Public**
and set:

```json
{ "role": "admin" }
```

or from the CLI:

```bash
npx clerk@latest api /users/<user_id>/metadata -X PATCH --yes -d '{"public_metadata":{"role":"admin"}}'
```

Sign out and back in (or wait up to a minute for the token to refresh) and an **Admin** tab appears.

Why this way: public metadata can only be written with the Clerk secret key or by a dashboard admin,
never from the browser, so a user can't promote themselves. The check happens in Convex on every call
(`isAdmin` in `convex/lib/auth.ts` requires the claim to be exactly `"admin"`), so it does not depend on
the UI. No extra table, no deploy needed to add an admin. The trade-off is that revoking admin takes
effect when the current token expires (60 seconds).

---

## Environment variables

| Where | Variable | What it is |
| --- | --- | --- |
| `.env.local` (Next.js) | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| | `CLERK_SECRET_KEY` | Clerk secret key. Server only, used by `proxy.ts` |
| | `CONVEX_DEPLOYMENT` | Written by `npx convex dev` |
| | `NEXT_PUBLIC_CONVEX_URL` | Convex client URL |
| | `NEXT_PUBLIC_CONVEX_SITE_URL` | Convex HTTP actions URL (for reference, n8n uses it) |
| Convex deployment (`npx convex env set`) | `CLERK_JWT_ISSUER_DOMAIN` | Clerk Frontend API URL, used by `convex/auth.config.ts` |
| | `LENDLOOP_HMAC_SECRET` | Shared HMAC secret for both directions |
| | `N8N_REQUEST_WEBHOOK_URL` | The request-notification webhook in n8n |
| `n8n/.env` (Docker) | `N8N_ENCRYPTION_KEY` | Encrypts anything n8n stores as a credential |
| | `LENDLOOP_HMAC_SECRET` | Same value as on Convex |
| | `LENDLOOP_CONVEX_SITE_URL` | Convex HTTP actions URL |
| | `N8N_PUBLIC_URL` | Optional, the tunnel URL if you want n8n to show it |

Templates: [`.env.example`](.env.example) and [`n8n/.env.example`](n8n/.env.example). Every real env
file is git-ignored. No secret is in the code or in the exported workflow JSON: the Code nodes read
`$env.LENDLOOP_HMAC_SECRET` at run time.

---

## Architecture

```
 Browser (Next.js, React)                  Convex                                n8n (Docker)
 ------------------------                  ------                                ------------
 ClerkProvider                             queries / mutations
  └ ConvexProviderWithClerk  ── JWT ──>    ctx.auth.getUserIdentity()
     useQuery / useMutation                 + RBAC helpers (convex/lib/auth.ts)
                                            │
                                            │ mutation commits ->
                                            │ scheduler.runAfter(0, notify.send)
                                            ▼
                                           notify.send (action)   ── signed POST ──>  Request notification
                                            retries with backoff                       verify HMAC -> 202
                                                                                       mock notify (log)
                         HTTP actions  <── signed POST /n8n/automation-events ──────── write back "sent"
                         (convex/http.ts)
                                       <── signed GET /n8n/overdue-loans ───────────── Overdue reminders
                                       <── signed POST /n8n/automation-events ──────── (daily 08:00 UTC)

                                                                                       Error handler
                                                                                       (errorWorkflow of both)
```

### Code map

```
convex/
  schema.ts            users, tools, loans, notifications, automationEvents
  model.ts             categories, conditions, statuses: shared by schema and UI
  lib/auth.ts          requireIdentity, requireAdmin, isAdmin, ensureUser
  lib/hmac.ts          sign / verify (Web Crypto), used both ways
  lib/dates.ts         YYYY-MM-DD helpers and date-range validation
  tools.ts             public list, list with filter, my listings, create / update / remove
  loans.ts             request, decide, markReturned, my requests, incoming, all (admin)
  users.ts             me, lenders (admin), setTrusted (admin)
  notify.ts            in-app notification + n8n payload: signs it, sends it, retries
  notifications.ts     the bell: my notifications, mark read
  automation.ts        idempotent write-back, overdue query
  http.ts              the two n8n endpoints
  seed.ts              demo data (internal only)
src/
  proxy.ts             Clerk on every request; signed-out visits to app pages redirect to sign-in
  app/page.tsx         public landing page
  app/(app)/...        signed-in pages
  app/manifest.ts      PWA manifest (public/sw.js is the service worker)
  components/ui/       shadcn/ui components
  components/map/      Leaflet maps, loaded client-only
  components/          tool dialog, request dialog, category tiles, bell, install modal, avatars
  lib/i18n.tsx         English/Arabic translations, language switch, RTL
public/images/         category photos and demo avatars (licences in public/images/CREDITS.md)
n8n/
  docker-compose.yml   n8n (+ optional Cloudflare quick tunnel)
  workflows/*.json     the exported workflows
```

### Data model

- **users**: `tokenIdentifier`, `clerkUserId`, `name` (first name), `imageUrl` (Clerk profile photo),
  `trustedLender`. A row is created on a user's first write. No email, phone or address is stored.
- **tools**: owner, name, category, condition, description, optional `location` (pickup spot, rounded
  to 3 decimals, about 100 m, on the server before it is stored).
- **notifications**: user, loan, event, title, body, `read`. Written in the same mutation as the loan
  change, so the bell works even when n8n is down.
- **loans**: tool, a snapshot of the tool name, lender, borrower, `startDate`, `endDate` (inclusive,
  `YYYY-MM-DD` in UTC so they sort as strings), `status` (`pending | approved | declined | returned`).
- **automationEvents**: loan, `kind` (`notification_sent | notification_failed | reminder_sent |
  reminder_failed`), `idempotencyKey` (unique), optional `detail`, `at`.

Decisions worth calling out:

- **The lender marks a loan returned**, not the borrower. The lender is the one who knows the tool is back.
- **Approving checks for overlap** with other approved loans on the same tool. Two pending requests for
  the same dates are fine; only one can be approved.
- **Deleting a listing** declines its pending requests (and notifies the borrowers). An owner can't
  delete a tool that is lent out; an admin can, and the loan history keeps the tool name.
- **Activity on loans**: the app reads `automationEvents` for each loan and shows "Reminder sent 2 days
  ago", "Notification failed 5 minutes ago" and so on.

---

## Security and data minimisation

**Authorisation lives in Convex, not in the UI.** Every public function starts with
`requireIdentity`, `requireAdmin` or `ensureUser`. Ownership is checked against the row in the
database, never against an id sent by the client:

| Action | Rule |
| --- | --- |
| List / edit a tool | Signed in. Edit only if you own it, admins included. |
| Remove a tool | Owner, or admin. |
| Request a loan | Signed in, not your own tool, valid range (not in the past, at most 30 days), no overlapping request of yours. |
| Approve / decline / mark returned | Only the lender of that loan. "Not found" and "not yours" give the same error so ids can't be probed. |
| See loans | Your own as borrower, your own as lender; all loans only for admins. |
| Mark Trusted Lender | Admins. |

The `proxy.ts` redirect and the hidden Admin tab are only for a nicer experience.

**Input is validated on the server** with Convex validators (types and enums) plus explicit checks
(name length, description length, real calendar dates).

**Webhooks are HMAC-signed in both directions.**

- Scheme: `hex(HMAC-SHA256(secret, timestamp + "." + rawBody))` in `x-lendloop-signature`, Unix seconds
  in `x-lendloop-timestamp`.
- The receiver rejects a timestamp more than 5 minutes off, which limits replay. Within that window a
  replay is harmless because every write is idempotent.
- Convex verifies with `crypto.subtle.verify` and n8n with `crypto.timingSafeEqual`, both constant time.
- n8n verifies the **raw** request body (the Webhook node's raw body option), not re-serialised JSON.
- Unsigned or bad requests get a 401 before any data is read. Malformed bodies get a 400; ids or keys
  that don't belong together get a 422.

**Secrets** live only in the Convex deployment env and in `n8n/.env`. The exported workflows contain
`$env.LENDLOOP_HMAC_SECRET`, not the value. n8n's port is bound to `127.0.0.1`.

**Data minimisation:**

- The public page gets only `name` and `category`, and only for tools available now. No ids, no owner.
- Signed-in users see a lender's first name and the Trusted Lender badge, nothing else. Owner user ids
  never leave the backend.
- Clerk's JWT template sends only `name` (first name), `role` and `picture` (profile photo URL) on top of the standard claims. No email.
- Convex never stores emails, so it can't leak them. Payloads to n8n contain exactly what one message
  needs: event, loan id, the recipient's Clerk user id and first name, tool name and dates. The other
  party is never included. A real sender would look up the contact address in Clerk with its own
  credential, at send time.
- In n8n only the verified, parsed payload moves past the verification node. The Webhook node's own
  execution data still holds the raw request, so execution retention matters (see production notes).

**Trade-off I accepted:** n8n's Code nodes read the secret through `$env`, which needs
`N8N_BLOCK_ENV_ACCESS_IN_NODE=false`. That lets every workflow on this instance read its environment.
Fine for a dedicated instance like this one; see the production notes for the alternative.

---

## Integration reliability

**Convex to n8n (request notifications)**

- A mutation schedules `notify.send` with `ctx.scheduler.runAfter(0, ...)`. It only runs if the
  mutation commits, so a failed approval never sends "approved".
- The action builds the payload from the database at send time, signs it and POSTs with a 10 s timeout.
- Non-2xx or network error: it reschedules itself with backoff (10 s, 1 min, 5 min, 30 min), five
  attempts in total. After the last one it records `notification_failed` on the loan, which shows in
  the UI, and logs an error in Convex.
- n8n answers **202 as soon as the signature checks out**, then does the work. Delivery is Convex's
  job, processing is n8n's job, and a slow write-back can't make Convex re-send.

**n8n workflows**

- Both HTTP Request nodes retry 3 times, 5 s apart.
- Both workflows set **LendLoop - Error handler** as their error workflow, so any run that still fails
  is logged with the workflow, execution id, failing node and message, and stays in the Executions list.
- In the reminder workflow, a failed send for one loan doesn't stop the others: it goes down the error
  output and is written back as `reminder_failed`.

**Idempotency**

- Every write-back carries a key that Convex defines and checks belongs to the loan:
  `<event>:<loanId>` for notifications (one per status change) and `reminder:<loanId>:<YYYY-MM-DD>`
  for reminders (one per loan per day).
- `automation.record` stores one row per key. Same key again: no-op (`"duplicate"`). A success after a
  failure with the same key upgrades the row (`"updated"`), so a retry that works replaces the failure.
- The overdue endpoint leaves out loans that already have a successful reminder today. Running the
  workflow twice, or n8n retrying, does not remind anyone twice.

---

## Tests

```bash
npm test           # vitest + convex-test, runs in a few seconds, no network
npx tsc --noEmit   # app and Convex types
npm run lint
npm run build      # needs .env.local (NEXT_PUBLIC_CONVEX_URL)
```

- `convex/rbac.test.ts`: signed-out access, owner-only edit, owner-or-admin remove, lender-only
  approve / return, no borrowing your own tool, overlap on approve, date validation, admin-only queries
  and `setTrusted`, and that a role like `"Admin "` grants nothing.
- `convex/lib/hmac.test.ts`: sign/verify round trip, tampered body, wrong secret, moved timestamp,
  stale and future timestamps, malformed headers.
- `convex/automation.test.ts`: 401 for unsigned / wrongly signed calls, the overdue payload shape,
  write-back idempotency (created, updated, duplicate), keys that don't match the loan, malformed
  bodies, the exact signed payload Convex sends, and retry-then-record-failure when n8n stays down.

### What I ran by hand

Against the Convex cloud dev deployment and n8n in Docker behind the quick tunnel:

- Signed, tampered and 10-minute-old requests to the n8n webhook: 202, 401, 401.
- `npx convex run seed:demo`, then the overdue workflow: the mock reminder was logged and
  `reminder_sent` was written back; a second run fetched no loans.
- `notify.send` for that loan: Convex reached n8n through the tunnel, the mock notification was logged
  and `notification_sent` was written back.
- A write-back for a loan id that doesn't exist: three retries, the run failed, and the error workflow ran.
- The public page renders the available tools from Convex.

Not run by hand: the signed-in pages in a browser (that needs a Clerk test user); the Convex side of
those pages is covered by the tests above.

---

## What I'd change for production

- **Separate secrets per direction**, and support two at once so they can be rotated without downtime.
- **Real delivery.** Swap the mock Code nodes for an email or push node. Look up the address in Clerk
  from `clerkUserId` with a scoped credential, and keep the per-event key so the provider can dedupe too.
- **No `$env` in Code nodes.** Use n8n external secrets or a custom credential type, and turn
  `N8N_BLOCK_ENV_ACCESS_IN_NODE` back on.
- **n8n hardening:** Postgres instead of SQLite, queue mode with workers, task runners in external mode
  (`n8nio/runners` sidecar), a stable domain with TLS instead of a quick tunnel, execution pruning, and
  the error workflow posting to an alert channel instead of a log line. Shorter execution retention,
  since successful runs keep the raw webhook request.
- **Durable outbox.** Notifications are scheduled functions today. An `outbox` table, or the Convex
  workflow / action-retrier components, would give one place to see and replay what is pending.
- **Pagination** for listings and loans (lists are capped at 100 to 500 rows now), and rate limiting on
  mutations and the HTTP endpoints.
- **Time zones.** Dates are UTC calendar days. A real product would store a time zone per neighbourhood
  and send reminders in local morning time.
- **Product:** cancelling a pending request, borrower-side "I returned it" with lender confirmation,
  photos, messaging between lender and borrower, neighbourhood scoping.
- **Production Clerk and Convex instances**, Clerk's production domain as the issuer, CI running the
  tests on every pull request, and Sentry or similar on both sides.

---

## Images and maps

- Category photos and demo avatars are free-licence images (CC0, public domain or CC BY) from Wikimedia
  Commons and Openverse. Each one's author, licence and source is in
  [`public/images/CREDITS.md`](public/images/CREDITS.md). The avatars are placeholders for the demo
  accounts; real users show their own Clerk profile photo.
- Maps use Leaflet with OpenStreetMap tiles. OSM's tile servers are fine for a demo but not for heavy
  production traffic, so in production I'd switch to a hosted tile provider (MapTiler, Stadia, Mapbox).

---

## License

LendLoop is open source under the [MIT License](LICENSE). Photos keep their own licences, listed in
[`public/images/CREDITS.md`](public/images/CREDITS.md). Tajawal and Geist are under the SIL Open Font License.
