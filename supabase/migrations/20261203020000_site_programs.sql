-- Programs and strands that staff can add, edit or hide from the CMS.
-- The code in lib/programs.ts stays as the backup. A row here either
--   * changes a program that already exists in the code (same school + slug), or
--   * adds a brand new program (a slug that is not in the code), or
--   * hides a program from the website (hidden = true).

create table if not exists public.site_programs (
  school text not null,
  slug text not null,
  position int not null default 1000,
  hidden boolean not null default false,
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (school, slug)
);

drop trigger if exists site_programs_set_updated_at on public.site_programs;
create trigger site_programs_set_updated_at
  before update on public.site_programs
  for each row execute function public.set_updated_at();

alter table public.site_programs enable row level security;

drop policy if exists "site_programs_public_read" on public.site_programs;
create policy "site_programs_public_read"
  on public.site_programs for select to anon, authenticated
  using (true);

drop policy if exists "site_programs_insert" on public.site_programs;
create policy "site_programs_insert"
  on public.site_programs for insert to authenticated
  with check (public.authorize('cms.write'));

drop policy if exists "site_programs_update" on public.site_programs;
create policy "site_programs_update"
  on public.site_programs for update to authenticated
  using (public.authorize('cms.write'))
  with check (public.authorize('cms.write'));

drop policy if exists "site_programs_delete" on public.site_programs;
create policy "site_programs_delete"
  on public.site_programs for delete to authenticated
  using (public.authorize('cms.write'));

grant all on public.site_programs to postgres, anon, authenticated, service_role;
