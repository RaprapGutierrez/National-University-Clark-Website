-- Retire editor and media staff roles.
-- Existing holders are promoted to admin so they keep CMS access.
-- Enum values remain in Postgres (dropping enum values is unsafe);
-- the app no longer grants or displays them.

-- Give editor/media users admin if they do not already have it
insert into public.user_roles (user_id, role)
select distinct ur.user_id, 'admin'::public.app_role
from public.user_roles ur
where ur.role in ('editor'::public.app_role, 'media'::public.app_role)
  and not exists (
    select 1
    from public.user_roles existing
    where existing.user_id = ur.user_id
      and existing.role = 'admin'::public.app_role
  )
on conflict do nothing;

-- Remove retired role assignments
delete from public.user_roles
where role in ('editor'::public.app_role, 'media'::public.app_role);

-- Remove retired permission matrix rows
delete from public.role_permissions
where role in ('editor'::public.app_role, 'media'::public.app_role);
