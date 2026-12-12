-- ============================================================================
-- N.C.S.S. OPERATIONS PORTAL — SUPABASE UPDATE (WEBSITE INQUIRIES TABLE)
-- Project ID: qecjsyubwzpsdhxlkvll
-- Safe to run on your existing live database (does NOT erase any existing data!)
-- Run this ONCE inside Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Create Website Inquiries table (links index.html contact form -> portal.html dashboard)
create table if not exists public.ncss_inquiries (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null,
  email text default '',
  location text default '',
  message text not null,
  status text not null default 'New',
  admin_notes text default '',
  addressed_by text default '',
  addressed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Explicit schema, table & sequence grants for browser publishable key (anon/authenticated)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.ncss_inquiries to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 3. Enable Row Level Security (RLS)
alter table public.ncss_inquiries enable row level security;

-- Drop old policies if re-running
drop policy if exists "ncss_inquiries_insert" on public.ncss_inquiries;
drop policy if exists "ncss_inquiries_select" on public.ncss_inquiries;
drop policy if exists "ncss_inquiries_update" on public.ncss_inquiries;
drop policy if exists "ncss_inquiries_delete" on public.ncss_inquiries;

-- Allow website visitors to submit inquiries & portal Admin/Staff to read, address, or delete them
create policy "ncss_inquiries_insert"
  on public.ncss_inquiries for insert
  to anon, authenticated
  with check (true);

create policy "ncss_inquiries_select"
  on public.ncss_inquiries for select
  to anon, authenticated
  using (true);

create policy "ncss_inquiries_update"
  on public.ncss_inquiries for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "ncss_inquiries_delete"
  on public.ncss_inquiries for delete
  to anon, authenticated
  using (true);

-- 4. Enable Supabase Realtime on ncss_inquiries so new queries pop into portal.html LIVE!
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ncss_inquiries'
  ) then
    alter publication supabase_realtime add table public.ncss_inquiries;
  end if;
end $$;

-- 5. Force PostgREST API to reload schema immediately
notify pgrst, 'reload schema';

-- Verification query (confirms table is live & ready)
select count(*) as total_inquiries from public.ncss_inquiries;
