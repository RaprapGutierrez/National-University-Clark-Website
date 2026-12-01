-- Developer is the only role that can grant/revoke staff roles.
-- Superadmin keeps full CMS access but loses roles.manage.

alter type public.app_role add value if not exists 'developer';

-- New enum values cannot be used in the same transaction in some PG versions.
-- Commit boundary: run functions/seeds after the type change is visible.
commit;

begin;

create or replace function public.is_developer()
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
      and role = 'developer'
  );
$$;

-- roles.manage: developer only.
-- Everything else: developer or superadmin still bypass role_permissions.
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

create or replace function public.has_role(check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_developer()
    or public.is_superadmin()
    or exists (
      select 1
      from public.user_roles
      where user_id = auth.uid()
        and role = check_role
    );
$$;

-- Only developers may mutate staff roles. First developer bootstrap allowed.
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
    if has_developer and not public.is_developer() then
      raise exception 'Only a developer can change staff roles';
    end if;

    if old.role = 'developer' then
      select count(*)::integer
      into developer_count
      from public.user_roles
      where role = 'developer';

      if developer_count <= 1 then
        raise exception 'Cannot remove the last developer';
      end if;
    end if;

    return old;
  end if;

  -- INSERT / UPDATE
  if new.role = 'developer' then
    if public.is_developer() or not has_developer then
      return new;
    end if;
    raise exception 'Only a developer can grant developer';
  end if;

  if public.is_developer() or not has_developer then
    return new;
  end if;

  raise exception 'Only a developer can grant staff roles';
end;
$$;

-- Seed developer permissions (full access including exclusive roles.manage)
insert into public.role_permissions (role, permission) values
  ('developer', 'cms.read'),
  ('developer', 'cms.write'),
  ('developer', 'cms.publish'),
  ('developer', 'cms.delete'),
  ('developer', 'media.read'),
  ('developer', 'media.write'),
  ('developer', 'media.delete'),
  ('developer', 'users.read'),
  ('developer', 'users.write'),
  ('developer', 'roles.manage')
on conflict do nothing;

-- Superadmin / admin must not manage roles — developer only.
delete from public.role_permissions
where permission = 'roles.manage'
  and role <> 'developer';

delete from public.role_permissions
where permission = 'users.write'
  and role <> 'developer';

-- Promote existing superadmins to developer (trigger off for bulk migrate)
alter table public.user_roles disable trigger user_roles_guard;

insert into public.user_roles (user_id, role)
select ur.user_id, 'developer'::public.app_role
from public.user_roles ur
where ur.role = 'superadmin'
on conflict do nothing;

alter table public.user_roles enable trigger user_roles_guard;

-- RLS: staff role mutations require developer
drop policy if exists "user_roles_insert" on public.user_roles;
drop policy if exists "user_roles_update" on public.user_roles;
drop policy if exists "user_roles_delete" on public.user_roles;

create policy "user_roles_insert"
  on public.user_roles for insert to authenticated
  with check (public.is_developer());

create policy "user_roles_update"
  on public.user_roles for update to authenticated
  using (public.is_developer())
  with check (public.is_developer());

create policy "user_roles_delete"
  on public.user_roles for delete to authenticated
  using (public.is_developer());

-- Role permission matrix edits: developer only
drop policy if exists "role_permissions_mutate_superadmin" on public.role_permissions;
create policy "role_permissions_mutate_developer"
  on public.role_permissions for all to authenticated
  using (public.is_developer())
  with check (public.is_developer());

grant execute on function public.is_developer() to authenticated, anon, service_role;

commit;
