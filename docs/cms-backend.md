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

## Roles

| Role | Staff label | Access |
|---|---|---|
| `developer` | Developer | Everything + exclusive staff invites / role changes |
| `superadmin` | Full editor | Stories + photos (cannot manage staff) |
| `admin` | Editor | Stories + photos |

## APIs

- `GET /api/admin/me` — staff session probe
- `POST /api/admin/bootstrap` — one-time superadmin (requires `SETUP_SECRET`)
- `GET/POST /api/cms`, `GET/PATCH/DELETE /api/cms/[id]`
- `GET/POST /api/media`, `GET/PATCH/DELETE /api/media/[id]`
- `GET/POST /api/admin/users`, `PUT /api/admin/users/[id]/roles`
