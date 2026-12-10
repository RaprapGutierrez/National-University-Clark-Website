# CMS / RBAC / Media (Supabase)

## Visibility rules

- **No public nav/footer links** to admin.
- `/admin` and `/admin/*` (except `/admin/login` and `/admin/setup`) return a normal **404** for students, guests, and signed-in users without a staff role.
- `/api/cms`, `/api/media`, `/api/admin/*` return **404** (not 401) for non-staff.
- `robots.txt` disallows admin/API paths; admin pages send `noindex`.
- Login rejects accounts that have Auth but **no** `user_roles` row (then signs them out).

Staff entry point: **`/admin/login`** (bookmark it; it is intentionally not linked).

## Setup checklist

1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` → `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SETUP_SECRET` (long random string)
3. In Supabase **SQL Editor**, run the full file:
   `supabase/migrations/20261202010000_cms_rbac_media.sql`
4. Restart `npm run dev`.
5. Open **`/admin/setup`**, enter `SETUP_SECRET` + your superadmin email/password.
6. Sign in at **`/admin/login`**.
7. Remove `SETUP_SECRET` from `.env.local` (setup page becomes 404).

## Roles (UML)

| Role | Staff label | Access |
|---|---|---|
| `developer` | Developer | Platform role: invite Administrators, grant Developer, full desk |
| `superadmin` | Administrator | Inherits Editor + manage Editors + site settings |
| `admin` | Editor | Log in, create/edit/publish, media, categories, moderate comments |

Visitors can view content, search (`/search`), and post comments (held for moderation by default).

## APIs

- `GET /api/admin/me` — staff session probe
- `POST /api/admin/auth/gate` — pre-login rate-limit gate
- `POST /api/admin/bootstrap` — one-time developer bootstrap (requires `SETUP_SECRET`)
- `GET/POST /api/cms`, `GET/PATCH/DELETE /api/cms/[id]`
- `GET/POST /api/cms/categories`, `PATCH/DELETE /api/cms/categories/[id]`
- `GET/POST /api/media`, `GET/PATCH/DELETE /api/media/[id]`
- `GET/POST /api/admin/users`, `PUT /api/admin/users/[id]/roles`
- `GET/PATCH /api/admin/comments`, `PATCH /api/admin/comments/[id]`
- `GET/PUT /api/admin/settings` — Administrator site settings
- `GET /api/search` — public search
- `GET/POST /api/comments` — public comments (approved read + pending post)

After deploying, run the SQL migration `supabase/migrations/20261210090000_uml_cms_flow.sql` in the Supabase SQL Editor.

## Security (what is actually protected)

Already in place / hardened here:

- **JWT sessions** via Supabase Auth (HttpOnly cookies, verified with `getClaims()` + RBAC)
- **Opaque 404** for non-staff on `/admin` and staff APIs (no login tease)
- **Same-origin checks** on mutating admin APIs (`Origin` / `Referer`)
- **Double-submit CSRF**: `nuc_csrf` cookie + `X-CSRF-Token` header (`adminFetch`)
- **Rate limits** on login gate, bootstrap, and admin APIs
- **Security headers**: CSP, HSTS (prod), `X-Frame-Options: DENY`, `nosniff`, COOP/CORP
- **Upload hardening**: MIME allow-list, extension match, 20MB cap, **no SVG** (XSS vector)
- **Error hygiene**: production 500s do not leak stack/DB details
- **Bootstrap**: timing-safe secret compare; disabled when `SETUP_SECRET` is removed

Injection / input hardening:

- No raw SQL strings in app code — Supabase client parameterized queries + RLS
- PostgREST search `.or(ilike…)` values are quoted/escaped (`lib/security/filters.ts`)
- CMS type/status/UUID allowlists on write paths
- CMS body/metadata sanitized (tags, schemes, block allowlist)
- Upload MIME allowlist + magic-byte sniff + extension match; SVG blocked

What you **cannot** “block” in an honest way:

- **Wireshark / packet capture** on a user’s own machine — use **HTTPS** (Vercel) so traffic is encrypted
- **Burp Suite / intercepting proxies** on a tester’s browser — TLS + cookie `HttpOnly` + origin checks stop *cross-site* abuse; local proxies used by the signed-in person can still see their own session
- Client-side “anti-tamper” theater does not replace RBAC, RLS, and rate limits

Operational checklist:

1. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only (never `NEXT_PUBLIC_`)
2. Remove `SETUP_SECRET` after bootstrap
3. Set `NEXT_PUBLIC_SITE_URL` to your real Vercel/custom domain
4. Prefer long staff passwords; rotate after invite
5. Configure Supabase Auth → URL configuration with your site URL + `/auth/callback` for password reset
6. Run `npm run test:cms` after CMS changes

## Staff features

- Editor desk (UML): create/edit (save draft), SEO metadata, preview, publish + schedule, unpublish, delete (confirm), upload media + alt text, categories & tags, revision history + restore
- Moderate visitor comments; Administrators manage Editors and site settings
- Page text updates (text + optional image blocks on chosen campus pages)
- Account password change + forgot-password email
- Home desk: recent activity + production readiness checklist

Also run `supabase/migrations/20261210230000_editor_revisions_seo.sql` for revision history.
