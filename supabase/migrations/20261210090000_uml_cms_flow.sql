-- UML-aligned CMS flow:
-- - Administrator (superadmin) may manage Editor (admin) staff
-- - Categories taxonomy
-- - Visitor comments with moderation

-- ---------------------------------------------------------------------------
-- 1. Administrator can invite / manage Editors (not Developer grants)
-- ---------------------------------------------------------------------------

create or replace function public.authorize(requested public.app_permission)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when requested = 'roles.manage'::public.app_permission then
      public.is_developer()
    when requested = 'users.write'::public.app_permission then
      public.is_developer() or public.is_superadmin()
    when public.is_developer() or public.is_superadmin() then
      true
    else exists (
      select 1
      from public.user_roles ur
      join public.role_permissions rp on rp.role = ur.role
      where ur.user_id = auth.uid()
        and rp.permission = requested
    )
  end;
$$;

create or replace function public.guard_user_roles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  has_developer boolean;
  developer_count integer;
begin
  select exists (
    select 1 from public.user_roles where role = 'developer'
  ) into has_developer;

  if tg_op = 'DELETE' then
    if old.role = 'developer' then
      if not public.is_developer() then
        raise exception 'Only a developer can change developer roles';
      end if;
      select count(*)::integer
      into developer_count
      from public.user_roles
      where role = 'developer';
      if developer_count <= 1 then
        raise exception 'Cannot remove the last developer';
      end if;
      return old;
    end if;

    if old.role = 'superadmin' then
      if not public.is_developer() then
        raise exception 'Only a developer can change Administrator roles';
      end if;
      return old;
    end if;

    -- Editor role rows: developer or administrator
    if public.is_developer() or public.is_superadmin() then
      return old;
    end if;
    raise exception 'Only an Administrator can change Editor roles';
  end if;

  -- INSERT / UPDATE
  if new.role = 'developer' then
    if public.is_developer() or not has_developer then
      return new;
    end if;
    raise exception 'Only a developer can grant developer';
  end if;

  if new.role = 'superadmin' then
    if public.is_developer() or not has_developer then
      return new;
    end if;
    raise exception 'Only a developer can grant Administrator';
  end if;

  -- admin (Editor)
  if public.is_developer() or public.is_superadmin() or not has_developer then
    return new;
  end if;

  raise exception 'Only an Administrator can grant Editor access';
end;
$$;

insert into public.role_permissions (role, permission) values
  ('superadmin', 'users.read'),
  ('superadmin', 'users.write')
on conflict do nothing;

drop policy if exists "user_roles_insert" on public.user_roles;
drop policy if exists "user_roles_update" on public.user_roles;
drop policy if exists "user_roles_delete" on public.user_roles;

create policy "user_roles_insert"
  on public.user_roles for insert to authenticated
  with check (
    public.is_developer()
    or (
      public.is_superadmin()
      and role = 'admin'::public.app_role
    )
  );

create policy "user_roles_update"
  on public.user_roles for update to authenticated
  using (
    public.is_developer()
    or (
      public.is_superadmin()
      and role = 'admin'::public.app_role
    )
  )
  with check (
    public.is_developer()
    or (
      public.is_superadmin()
      and role = 'admin'::public.app_role
    )
  );

create policy "user_roles_delete"
  on public.user_roles for delete to authenticated
  using (
    public.is_developer()
    or (
      public.is_superadmin()
      and role = 'admin'::public.app_role
    )
  );

-- ---------------------------------------------------------------------------
-- 2. Categories
-- ---------------------------------------------------------------------------

create table if not exists public.cms_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists cms_categories_set_updated_at on public.cms_categories;
create trigger cms_categories_set_updated_at
  before update on public.cms_categories
  for each row execute function public.set_updated_at();

alter table public.cms_entries
  add column if not exists category_id uuid references public.cms_categories (id) on delete set null;

create index if not exists cms_entries_category_id_idx on public.cms_entries (category_id);

alter table public.cms_categories enable row level security;

drop policy if exists "cms_categories_public_read" on public.cms_categories;
create policy "cms_categories_public_read"
  on public.cms_categories for select to anon, authenticated
  using (true);

drop policy if exists "cms_categories_insert" on public.cms_categories;
create policy "cms_categories_insert"
  on public.cms_categories for insert to authenticated
  with check (public.authorize('cms.write'));

drop policy if exists "cms_categories_update" on public.cms_categories;
create policy "cms_categories_update"
  on public.cms_categories for update to authenticated
  using (public.authorize('cms.write'))
  with check (public.authorize('cms.write'));

drop policy if exists "cms_categories_delete" on public.cms_categories;
create policy "cms_categories_delete"
  on public.cms_categories for delete to authenticated
  using (public.authorize('cms.delete'));

grant all on public.cms_categories to postgres, anon, authenticated, service_role;

insert into public.cms_categories (name, slug, description) values
  ('Campus', 'campus', 'General campus news and updates'),
  ('Academics', 'academics', 'Teaching, programs, and academic life'),
  ('Events', 'events', 'Workshops, assemblies, and celebrations'),
  ('Research', 'research', 'Faculty and student research')
on conflict (slug) do nothing;

-- Best-effort backfill from body.tag
update public.cms_entries e
set category_id = c.id
from public.cms_categories c
where e.category_id is null
  and lower(coalesce(e.body->>'tag', '')) = lower(c.name);

-- ---------------------------------------------------------------------------
-- 3. Comments
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.comment_status as enum ('pending', 'approved', 'rejected');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.cms_comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.cms_entries (id) on delete cascade,
  author_name text not null,
  author_email text,
  body text not null,
  status public.comment_status not null default 'pending',
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  moderated_by uuid references public.profiles (id) on delete set null,
  moderated_at timestamptz
);

create index if not exists cms_comments_entry_status_idx
  on public.cms_comments (entry_id, status, created_at desc);
create index if not exists cms_comments_status_idx
  on public.cms_comments (status, created_at desc);

drop trigger if exists cms_comments_set_updated_at on public.cms_comments;
create trigger cms_comments_set_updated_at
  before update on public.cms_comments
  for each row execute function public.set_updated_at();

alter table public.cms_comments enable row level security;

drop policy if exists "cms_comments_public_read_approved" on public.cms_comments;
create policy "cms_comments_public_read_approved"
  on public.cms_comments for select to anon, authenticated
  using (
    status = 'approved'::public.comment_status
    or public.authorize('cms.read')
  );

drop policy if exists "cms_comments_public_insert" on public.cms_comments;
create policy "cms_comments_public_insert"
  on public.cms_comments for insert to anon, authenticated
  with check (status = 'pending'::public.comment_status);

drop policy if exists "cms_comments_staff_update" on public.cms_comments;
create policy "cms_comments_staff_update"
  on public.cms_comments for update to authenticated
  using (public.authorize('cms.write'))
  with check (public.authorize('cms.write'));

drop policy if exists "cms_comments_staff_delete" on public.cms_comments;
create policy "cms_comments_staff_delete"
  on public.cms_comments for delete to authenticated
  using (public.authorize('cms.delete'));

grant all on public.cms_comments to postgres, anon, authenticated, service_role;
