-- NU Clark CMS + RBAC + media foundation
-- Roles: superadmin (full), admin, editor, media

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.app_role as enum (
  'superadmin',
  'admin',
  'editor',
  'media'
);

create type public.app_permission as enum (
  'cms.read',
  'cms.write',
  'cms.publish',
  'cms.delete',
  'media.read',
  'media.write',
  'media.delete',
  'users.read',
  'users.write',
  'roles.manage'
);

create type public.cms_status as enum ('draft', 'published', 'archived');

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_email_idx on public.profiles (email);

-- ---------------------------------------------------------------------------
-- RBAC tables
-- ---------------------------------------------------------------------------
create table public.user_roles (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index user_roles_user_id_idx on public.user_roles (user_id);
create index user_roles_role_idx on public.user_roles (role);

create table public.role_permissions (
  id bigint generated always as identity primary key,
  role public.app_role not null,
  permission public.app_permission not null,
  unique (role, permission)
);

-- ---------------------------------------------------------------------------
-- Media library
-- ---------------------------------------------------------------------------
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'media',
  path text not null,
  filename text not null,
  mime_type text,
  size_bytes bigint,
  width integer,
  height integer,
  alt text,
  folder text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (bucket, path)
);

create index media_assets_folder_idx on public.media_assets (folder);
create index media_assets_created_at_idx on public.media_assets (created_at desc);
create index media_assets_mime_type_idx on public.media_assets (mime_type);

-- ---------------------------------------------------------------------------
-- CMS entries (pages, posts, events, news, generic blocks)
-- ---------------------------------------------------------------------------
create table public.cms_entries (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  slug text not null,
  title text not null,
  status public.cms_status not null default 'draft',
  excerpt text,
  body jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  cover_media_id uuid references public.media_assets (id) on delete set null,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, slug)
);

create index cms_entries_type_status_idx on public.cms_entries (type, status);
create index cms_entries_published_at_idx on public.cms_entries (published_at desc nulls last);
create index cms_entries_updated_at_idx on public.cms_entries (updated_at desc);

-- ---------------------------------------------------------------------------
-- Audit log (superadmin / admin visibility)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_id_idx on public.audit_logs (actor_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger cms_entries_set_updated_at
  before update on public.cms_entries
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'superadmin'
  );
$$;

create or replace function public.has_role(check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_superadmin()
    or exists (
      select 1
      from public.user_roles
      where user_id = auth.uid()
        and role = check_role
    );
$$;

create or replace function public.has_any_staff_role()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
  );
$$;

create or replace function public.authorize(requested public.app_permission)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_superadmin()
    or exists (
      select 1
      from public.user_roles ur
      join public.role_permissions rp on rp.role = ur.role
      where ur.user_id = auth.uid()
        and rp.permission = requested
    );
$$;

create or replace function public.current_user_roles()
returns public.app_role[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(role order by role), '{}')
  from public.user_roles
  where user_id = auth.uid();
$$;

-- Prevent non-superadmins from granting/revoking superadmin.
-- First superadmin bootstrap is allowed when none exist yet.
create or replace function public.guard_user_roles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  has_superadmin boolean;
begin
  select exists (
    select 1 from public.user_roles where role = 'superadmin'
  ) into has_superadmin;

  if tg_op = 'DELETE' then
    if old.role = 'superadmin' and not public.is_superadmin() then
      raise exception 'Only superadmin can revoke superadmin';
    end if;
    return old;
  end if;

  if new.role = 'superadmin' then
    if public.is_superadmin() or not has_superadmin then
      return new;
    end if;
    raise exception 'Only superadmin can grant superadmin';
  end if;

  if not (public.authorize('roles.manage') or public.is_superadmin()) then
    raise exception 'Missing roles.manage permission';
  end if;

  return new;
end;
$$;

create trigger user_roles_guard
  before insert or update or delete on public.user_roles
  for each row execute function public.guard_user_roles();

-- ---------------------------------------------------------------------------
-- Seed permissions
-- ---------------------------------------------------------------------------
insert into public.role_permissions (role, permission) values
  -- superadmin gets everything via is_superadmin(); still seed for clarity
  ('superadmin', 'cms.read'),
  ('superadmin', 'cms.write'),
  ('superadmin', 'cms.publish'),
  ('superadmin', 'cms.delete'),
  ('superadmin', 'media.read'),
  ('superadmin', 'media.write'),
  ('superadmin', 'media.delete'),
  ('superadmin', 'users.read'),
  ('superadmin', 'users.write'),
  ('superadmin', 'roles.manage'),

  ('admin', 'cms.read'),
  ('admin', 'cms.write'),
  ('admin', 'cms.publish'),
  ('admin', 'cms.delete'),
  ('admin', 'media.read'),
  ('admin', 'media.write'),
  ('admin', 'media.delete'),
  ('admin', 'users.read'),

  ('editor', 'cms.read'),
  ('editor', 'cms.write'),
  ('editor', 'cms.publish'),
  ('editor', 'media.read'),
  ('editor', 'media.write'),

  ('media', 'media.read'),
  ('media', 'media.write'),
  ('media', 'media.delete'),
  ('media', 'cms.read');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.media_assets enable row level security;
alter table public.cms_entries enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
create policy "profiles_select_own_or_staff"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.authorize('users.read') or public.is_superadmin());

create policy "profiles_update_own_or_admin"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.authorize('users.write') or public.is_superadmin())
  with check (id = auth.uid() or public.authorize('users.write') or public.is_superadmin());

-- user_roles: readable by self / staff; mutations gated by trigger + roles.manage
create policy "user_roles_select"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.authorize('users.read') or public.is_superadmin());

create policy "user_roles_insert"
  on public.user_roles for insert to authenticated
  with check (public.authorize('roles.manage') or public.is_superadmin());

create policy "user_roles_update"
  on public.user_roles for update to authenticated
  using (public.authorize('roles.manage') or public.is_superadmin())
  with check (public.authorize('roles.manage') or public.is_superadmin());

create policy "user_roles_delete"
  on public.user_roles for delete to authenticated
  using (public.authorize('roles.manage') or public.is_superadmin());

-- role_permissions: staff can read
create policy "role_permissions_select"
  on public.role_permissions for select to authenticated
  using (public.has_any_staff_role());

create policy "role_permissions_mutate_superadmin"
  on public.role_permissions for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- cms: public can read published; staff by permission
create policy "cms_public_read_published"
  on public.cms_entries for select to anon, authenticated
  using (status = 'published' or public.authorize('cms.read'));

create policy "cms_insert"
  on public.cms_entries for insert to authenticated
  with check (public.authorize('cms.write'));

create policy "cms_update"
  on public.cms_entries for update to authenticated
  using (public.authorize('cms.write'))
  with check (public.authorize('cms.write'));

create policy "cms_delete"
  on public.cms_entries for delete to authenticated
  using (public.authorize('cms.delete'));

-- media metadata
create policy "media_public_read"
  on public.media_assets for select to anon, authenticated
  using (true);

create policy "media_insert"
  on public.media_assets for insert to authenticated
  with check (public.authorize('media.write'));

create policy "media_update"
  on public.media_assets for update to authenticated
  using (public.authorize('media.write'))
  with check (public.authorize('media.write'));

create policy "media_delete"
  on public.media_assets for delete to authenticated
  using (public.authorize('media.delete'));

-- audit logs
create policy "audit_select_staff"
  on public.audit_logs for select to authenticated
  using (public.authorize('users.read') or public.is_superadmin());

create policy "audit_insert_staff"
  on public.audit_logs for insert to authenticated
  with check (public.has_any_staff_role());

-- ---------------------------------------------------------------------------
-- Storage bucket + policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  52428800, -- 50MB
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
    'video/webm'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media_storage_public_read"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "media_storage_staff_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.authorize('media.write'));

create policy "media_storage_staff_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.authorize('media.write'))
  with check (bucket_id = 'media' and public.authorize('media.write'));

create policy "media_storage_staff_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.authorize('media.delete'));

-- ---------------------------------------------------------------------------
-- API role grants (required when auto-expose is off)
-- ---------------------------------------------------------------------------
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, anon, authenticated, service_role;
grant all on all sequences in schema public to postgres, anon, authenticated, service_role;
grant all on all routines in schema public to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to postgres, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Bootstrap note:
-- Create the first superadmin with scripts/bootstrap-superadmin.mjs
-- or via /admin/setup when SETUP_SECRET is set.
-- ---------------------------------------------------------------------------
