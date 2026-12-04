-- Editable website text (home page sections first, more pages later).
-- One row per section, e.g. key = 'home-hero'. The code keeps the original
-- text as a backup, so an empty table never breaks the site.

create table if not exists public.site_content (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists site_content_set_updated_at on public.site_content;
create trigger site_content_set_updated_at
  before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

drop policy if exists "site_content_public_read" on public.site_content;
create policy "site_content_public_read"
  on public.site_content for select to anon, authenticated
  using (true);

drop policy if exists "site_content_insert" on public.site_content;
create policy "site_content_insert"
  on public.site_content for insert to authenticated
  with check (public.authorize('cms.write'));

drop policy if exists "site_content_update" on public.site_content;
create policy "site_content_update"
  on public.site_content for update to authenticated
  using (public.authorize('cms.write'))
  with check (public.authorize('cms.write'));

drop policy if exists "site_content_delete" on public.site_content;
create policy "site_content_delete"
  on public.site_content for delete to authenticated
  using (public.authorize('cms.write'));

grant all on public.site_content to postgres, anon, authenticated, service_role;
