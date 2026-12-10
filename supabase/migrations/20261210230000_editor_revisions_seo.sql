-- Editor UML: revision history + restore for cms_entries

create table if not exists public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.cms_entries (id) on delete cascade,
  revision_number integer not null,
  snapshot jsonb not null default '{}'::jsonb,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (entry_id, revision_number)
);

create index if not exists cms_revisions_entry_created_idx
  on public.cms_revisions (entry_id, created_at desc);

alter table public.cms_revisions enable row level security;

drop policy if exists "cms_revisions_staff_read" on public.cms_revisions;
create policy "cms_revisions_staff_read"
  on public.cms_revisions for select to authenticated
  using (public.authorize('cms.read'));

drop policy if exists "cms_revisions_staff_insert" on public.cms_revisions;
create policy "cms_revisions_staff_insert"
  on public.cms_revisions for insert to authenticated
  with check (public.authorize('cms.write'));

drop policy if exists "cms_revisions_staff_delete" on public.cms_revisions;
create policy "cms_revisions_staff_delete"
  on public.cms_revisions for delete to authenticated
  using (public.authorize('cms.delete'));

grant all on public.cms_revisions to postgres, anon, authenticated, service_role;
