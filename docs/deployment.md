# MJLum V2 Deployment & Platform Setup Tutorial

This guide walks through every platform and deployment step required to host **MJLum (麻雀諗) Version 2** end-to-end:

- **Frontend:** Expo web static SPA hosted on **Cloudflare Workers** (`frontend/`).
- **Backend:** Dedicated **Supabase** project holding Postgres (17 migrations), 15 Edge Functions, Auth, Realtime, and the daily `expire-rooms` cron job (`backend/`).
- **Identity & Email:** **Google Cloud OAuth 2.0** (Google sign-in) and **Gmail SMTP** (6-digit login OTPs + Chinese room/history deletion notices).

> [!IMPORTANT]
> **Security rule:** Never commit credentials or secret keys to Git, and never place `SUPABASE_SERVICE_ROLE_KEY`, `GM_MAIL_APP_PASSWORD`, `CRON_SECRET`, or `GOOGLE_CLIENT_SECRET` in any `EXPO_PUBLIC_*` variable. The frontend build (`npm run build:cloudflare`) explicitly fails if a service-role key is exposed.

---

## Current UAT Environment (Public Identifiers)

Keep secrets out of Git; only public identifiers are recorded here:

| Item | UAT Value |
|---|---|
| Supabase project | `mjlum-uat` (`enxexcuzjedhjcmscmaa`) |
| Supabase API URL | `https://enxexcuzjedhjcmscmaa.supabase.co` |
| Cloudflare Worker name | `mjlum` |
| Live UAT site | `https://mjlum.justin610810.workers.dev/` |

---

## Prerequisites

- **Node.js:** `22.13+` (within 22.x) or `24.3+` (within 24.x) and `npm`
- **Accounts:** Supabase, Cloudflare, Google Cloud Console, and a Google account with **2-Step Verification** enabled (for Gmail App Password)
- **Git repository:** `MJLum-WebApp` on the `uat` branch

---

## Part 1 — Create & Provision the Supabase Project

### 1.1 Create a dedicated Supabase project
1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and click **New project**.
2. Create a dedicated project for MJLum (keep it separate from any other app such as Travel Bill Splitting).
3. Choose a strong database password and the closest region (e.g., `ap-northeast-2` or `ap-southeast-1`).
4. Once provisioned, go to **Project Settings → API** and note:
   - **Project Reference (`<project-ref>`)**
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **Publishable / Anon Key** (public — safe for frontend)
   - **Service Role Key** (secret — server-side only)

### 1.2 Install dependencies and push all 17 SQL migrations
From the repository root:

```bash
cd backend
npm ci
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

This applies all 17 migrations in order (`room_row` through `service_role_privileges`), creating the room tables, canonical membership tables, atomic RPCs, private Realtime authorization, notification outbox, and service-role grants.

### 1.3 Run local backend verification (optional sanity check)
```bash
npm run lint
npm run typecheck
npm test
npm exec --yes --package=deno@2 -- deno check supabase/functions/_shared/serve.ts
```

---

## Part 2 — Google OAuth & Gmail SMTP Setup

### 2.1 Create a Gmail App Password (for OTPs & deletion notices)
1. Sign in to the Google account that will send MJLum emails (same Google account used for Travel Bill Splitting).
2. Go to **Google Account → Security → 2-Step Verification** (enable it if not already on).
3. Open **App passwords**, create a new app password named `MJLum`, and copy the 16-character password.
4. Keep these two values ready:
   - `GM_MAIL_FROM` = your Gmail address
   - `GM_MAIL_APP_PASSWORD` = the 16-character App Password (without spaces)

### 2.2 Create a Google OAuth 2.0 Web Client (for Google login)
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**.
2. Configure the **OAuth consent screen** if you have not already done so.
3. Click **Create Credentials → OAuth client ID → Web application**.
4. Under **Authorized JavaScript origins**, add your site origin:
   - `https://<your-worker-domain>` (e.g. `https://mjlum.justin610810.workers.dev`)
5. Under **Authorized redirect URIs**, add your Supabase Auth callback:
   - `https://<project-ref>.supabase.co/auth/v1/callback`
6. Save and copy the **Client ID** and **Client Secret**.

---

## Part 3 — Configure Supabase Auth

All steps below are in the **Supabase Dashboard** for your project:

### 3.1 URL Configuration
Go to **Authentication → URL Configuration**:
- **Site URL:** `https://<your-worker-domain>` (e.g. `https://mjlum.justin610810.workers.dev`)
- **Redirect URLs:** Add `https://<your-worker-domain>/**` (this allows OAuth and invite links like `/join/<token>` to redirect back cleanly).

### 3.2 Enable Google Login
Go to **Authentication → Sign In / Providers → Google**:
- Toggle **Enable Sign in with Google** ON.
- Paste the **Client ID** and **Client Secret** from Part 2.2 and save.

### 3.3 Configure Email Login & Custom Gmail SMTP
Go to **Project Settings → Authentication → SMTP Settings** (or **Authentication → Notifications / SMTP**):
- Toggle **Enable Custom SMTP** ON.
- **Sender email:** `<GM_MAIL_FROM>`
- **Sender name:** `麻雀諗`
- **Host:** `smtp.gmail.com`
- **Port number:** `587`
- **Username:** `<GM_MAIL_FROM>`
- **Password:** `<GM_MAIL_APP_PASSWORD>`
- Save.

### 3.4 Set Email OTP & Rate-Limit Rules
Go to **Authentication → Sign In / Providers → Email** and **Authentication → Rate Limits**, and verify:
- **Enable Email provider:** ON
- **OTP Length:** `6` digits
- **OTP Expiry:** `600` seconds (10 minutes)
- **Minimum resend interval (cooldown):** `60` seconds
- **Rate limit for emails sent:** `30` emails per hour

---

## Part 4 — Set Edge Function Secrets & Deploy All 15 Functions

### 4.1 Generate `CRON_SECRET`
Generate a random 32-byte hex secret on your machine:

```bash
openssl rand -hex 32
```

### 4.2 Configure Edge Function Secrets
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by Supabase. Set the four MJLum-specific secrets via CLI (from `backend/`) or in **Dashboard → Edge Functions → Secrets**:

```bash
npx supabase secrets set \
  ALLOWED_ORIGINS="https://<your-worker-domain>" \
  CRON_SECRET="<your-generated-cron-secret>" \
  GM_MAIL_FROM="<your-gmail-address>" \
  GM_MAIL_APP_PASSWORD="<your-16-char-app-password>"
```

*(If you serve previews or a custom domain as well, separate origins with commas in `ALLOWED_ORIGINS`.)*

### 4.3 Deploy All 15 Edge Functions
From `backend/`:

```bash
npx supabase functions deploy
npx supabase functions deploy expire-rooms --no-verify-jwt
```

This deploys all 15 functions:
- `check-room-code`, `generate-room-code`, `close-room-code`
- `list-rooms`, `read-room`, `save-game`, `delete-room`, `clear-history`
- `list-members`, `leave-room`, `set-member-role`, `kick-member`
- `rename-account`, `delete-account`
- `expire-rooms` (must have `verify_jwt = false` because it authorizes via `x-cron-secret` instead of a user JWT)

> [!NOTE]
> All 14 user functions validate the caller's bearer token directly against GoTrue inside `supabase/functions/_shared/serve.ts`. If your Supabase project uses newer asymmetric JWT signing keys and the Edge gateway rejects valid tokens with `401 Invalid JWT`, redeploy those functions with `--no-verify-jwt`.

---

## Part 5 — Schedule the `expire-rooms` Daily Job

`expire-rooms` deletes rooms that have reached their 1-year retention limit and retries up to 25 pending notification emails from `room_notice_outbox` per run.

### Using Supabase Cron (`pg_cron` + `pg_net`)
1. In the Supabase Dashboard, go to **Database → Extensions** (or **Integrations → Cron**) and enable **`pg_cron`** and **`pg_net`**.
2. Go to **Integrations → Cron → Jobs → Create job**:
   - **Name:** `expire-rooms`
   - **Schedule:** `0 19 * * *` (daily at 19:00 UTC = 03:00 Asia/Hong_Kong)
   - **Type:** HTTP Request (POST)
   - **URL:** `https://<project-ref>.supabase.co/functions/v1/expire-rooms`
   - **Headers:**
     - `Content-Type: application/json`
     - `x-cron-secret: <your-CRON_SECRET>`
   - **Body:** `{}`
3. Save the job.

### Verify the schedule in SQL Editor
```sql
SELECT jobid, jobname, schedule, active FROM cron.job;
```

After the job runs, inspect execution results:
```sql
SELECT jobid, status, return_message, start_time
FROM cron.job_run_details
ORDER BY start_time DESC
LIMIT 5;
```

---

## Part 6 — Deploy the Frontend to Cloudflare Workers

The web client is an Expo static SPA exported to `frontend/dist` and served by Cloudflare Workers static assets (`frontend/wrangler.jsonc`). There is no custom Worker script; unknown paths automatically fall back to `index.html` (`not_found_handling: "single-page-application"`).

### 6.1 Create & Connect the Worker
1. Open [Cloudflare Dashboard → Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Click **Create → Workers → Import a repository** and select `JustinBSG/MJLum-WebApp`.
3. Configure the build settings:
   - **Worker name:** `mjlum` (must match `"name"` in `frontend/wrangler.jsonc`)
   - **Root directory:** `frontend`
   - **Build command:** `npm run build:cloudflare`
   - **Deploy command:** `npx wrangler deploy`
   - **Production branch:** `uat` (for UAT) or `main` (when promoting to production)
   - **Preview builds:** Enabled (optional, for feature branches)

### 6.2 Configure Build Variables
In Cloudflare Worker **Settings → Build → Variables and secrets**, add these **public** build variables:

| Variable | Value |
|---|---|
| `PROD_EXPO_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `PROD_EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase public anon key |
| `STAGING_EXPO_PUBLIC_SUPABASE_URL` | Staging Supabase URL (can match UAT if single env) |
| `STAGING_EXPO_PUBLIC_SUPABASE_ANON_KEY` | Staging Supabase public anon key |
| `NODE_VERSION` | `22` |
| `PRODUCTION_BRANCH` | `uat` *(update to `main` when promoting)* |

When Cloudflare builds the branch matching `PRODUCTION_BRANCH`, `frontend/scripts/build-cloudflare.mjs` selects the `PROD_EXPO_PUBLIC_*` pair; all other branches select `STAGING_EXPO_PUBLIC_*`.

### 6.3 Local Development & Export Verification
To run locally against your hosted Supabase project, create an ignored `frontend/.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

Then from `frontend/`:

```bash
npm ci
npm run web
```

To verify the production export locally:

```bash
npm run lint
npm run typecheck
npm test
PROD_EXPO_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co" \
PROD_EXPO_PUBLIC_SUPABASE_ANON_KEY="<your-anon-key>" \
PRODUCTION_BRANCH="uat" \
WORKERS_CI_BRANCH="uat" \
npm run build:cloudflare
```

---

## Part 7 — Post-Deployment Smoke Checks

Run these quick checks after deployment:

1. **Worker root & deep SPA route return `200`:**
   ```bash
   curl -sS -o /dev/null -w "root:%{http_code}\n" https://<your-worker-domain>/
   curl -sS -o /dev/null -w "deep-route:%{http_code}\n" https://<your-worker-domain>/join/test-token
   ```
2. **CORS preflight returns `204` with your site origin:**
   ```bash
   curl -sS -i -X OPTIONS \
     -H "Origin: https://<your-worker-domain>" \
     -H "Access-Control-Request-Method: POST" \
     https://<project-ref>.supabase.co/functions/v1/list-rooms
   ```
   Confirm `HTTP/2 204` and `access-control-allow-origin: https://<your-worker-domain>`.
3. **Run Hosted Acceptance (`V01`–`V12`):** Follow the full real-device verification checklist in [TODO.md](TODO.md).

---

## Part 8 — Promoting UAT to Production (`v2.0.0`)

Once all `V01`–`V12` acceptance checks pass and results are recorded in [TODO.md](TODO.md):

1. *(Optional, recommended for clean prod isolation)* Repeat Parts 1–6 for a separate Production Supabase project and Cloudflare custom domain, updating `ALLOWED_ORIGINS`, Auth URLs, Google OAuth origins/redirects, and Cloudflare `PROD_EXPO_PUBLIC_*` variables.
2. Merge `uat` → `main`.
3. Update `PRODUCTION_BRANCH` in Cloudflare to `main` (if switching production deploys to `main`).
4. Bump the app version to `2.0.0` and create the `v2.0.0` Git tag.

---

## Troubleshooting

| Symptom | Likely Cause & Fix |
|---|---|
| `401 Invalid JWT` from Edge Functions after logging in | Gateway JWT verification mismatch on newer Supabase signing keys. Redeploy the 14 user functions with `--no-verify-jwt` (token verification still runs inside `_shared/serve.ts`). |
| Browser CORS error calling Edge Functions | `ALLOWED_ORIGINS` secret is missing your exact site origin (`https://...` with no trailing slash). Update the secret and redeploy. |
| Google login redirects to `localhost` or fails callback | Update **Authentication → URL Configuration** (`Site URL` and `Redirect URLs` including `/**`) and Google Cloud OAuth **Authorized redirect URIs** (`https://<project-ref>.supabase.co/auth/v1/callback`). |
| OTP or deletion emails not arriving | Check Gmail App Password (16 chars, no spaces), verify Custom SMTP is enabled in Supabase Auth, and verify `GM_MAIL_FROM` / `GM_MAIL_APP_PASSWORD` in Edge Function secrets. Check `room_notice_outbox` for queued deletion notices. |
| `npm run build:cloudflare` fails immediately | Missing `PROD_EXPO_PUBLIC_*` / `STAGING_EXPO_PUBLIC_*` pair for the current branch, or a service-role key was accidentally placed in a public build variable. |
