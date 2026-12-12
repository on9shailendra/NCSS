-- ============================================================================
-- N.C.S.S. OPERATIONS PORTAL — SUPABASE CLOUD DATABASE SETUP
-- Project ID: qecjsyubwzpsdhxlkvll
-- Run this entire script ONCE inside Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Core per-module collection table (prevents cross-module overwrite conflicts)
create table if not exists public.ncss_portal_collections (
  collection_key text primary key,
  payload jsonb not null default '[]'::jsonb,
  updated_by text default 'System',
  updated_at timestamptz not null default now()
);

-- 2. Lightweight audit trail table (tracks who saved which module & when)
create table if not exists public.ncss_audit_log (
  id bigint generated always as identity primary key,
  collection_key text not null,
  actor text not null default 'System',
  summary text default '',
  created_at timestamptz not null default now()
);

-- 3. Explicit schema, table & sequence grants for browser publishable key (anon/authenticated)
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.ncss_portal_collections to anon, authenticated;
grant select, insert on table public.ncss_audit_log to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 4. Enable Row Level Security (RLS)
alter table public.ncss_portal_collections enable row level security;
alter table public.ncss_audit_log enable row level security;

-- Drop old policies if re-running script
drop policy if exists "ncss_collections_read" on public.ncss_portal_collections;
drop policy if exists "ncss_collections_write" on public.ncss_portal_collections;
drop policy if exists "ncss_collections_update" on public.ncss_portal_collections;
drop policy if exists "ncss_audit_read" on public.ncss_audit_log;
drop policy if exists "ncss_audit_insert" on public.ncss_audit_log;

-- Allow portal web app (publishable/anon key) to read & sync collections
create policy "ncss_collections_read"
  on public.ncss_portal_collections for select
  to anon, authenticated
  using (true);

create policy "ncss_collections_write"
  on public.ncss_portal_collections for insert
  to anon, authenticated
  with check (true);

create policy "ncss_collections_update"
  on public.ncss_portal_collections for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "ncss_audit_read"
  on public.ncss_audit_log for select
  to anon, authenticated
  using (true);

create policy "ncss_audit_insert"
  on public.ncss_audit_log for insert
  to anon, authenticated
  with check (true);

-- 5. Enable Supabase Realtime so Supervisor & Admin devices sync live
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ncss_portal_collections'
  ) then
    alter publication supabase_realtime add table public.ncss_portal_collections;
  end if;
end $$;

-- 6. Seed initial CLEAN production database
-- IMPORTANT: Change the Admin email & password below BEFORE clicking Run!
insert into public.ncss_portal_collections (collection_key, payload, updated_by)
values
  (
    'users',
    '[
      {
        "id": "u-admin-1",
        "name": "Mr. R.K. Singh (CMD)",
        "email": "admin@ncss.in",
        "password": "ChangeThisStrongPassword@2026",
        "role": "admin",
        "accessKey": "",
        "assignedSites": [],
        "active": true
      }
    ]'::jsonb,
    'Initial Setup'
  ),
  ('sites', '[]'::jsonb, 'Initial Setup'),
  ('personnel', '[]'::jsonb, 'Initial Setup'),
  ('sheets', '[]'::jsonb, 'Initial Setup'),
  ('advances', '[]'::jsonb, 'Initial Setup'),
  ('paymentSheets', '[]'::jsonb, 'Initial Setup'),
  ('invoices', '[]'::jsonb, 'Initial Setup'),
  ('requestLetters', '[]'::jsonb, 'Initial Setup'),
  ('sentUpdates', '[]'::jsonb, 'Initial Setup'),
  (
    'settings',
    '{
      "payrollConfig": {
        "epfRate": 12,
        "employerEpfRate": 12,
        "esicRate": 0.75,
        "employerEsicRate": 3.25
      },
      "counters": {
        "staffSG": 402,
        "staffSS": 3,
        "invoiceSeq": 12,
        "appointmentSeq": 9,
        "experienceSeq": 0,
        "requestSeq": 1047
      },
      "nextPkSeq": 1016
    }'::jsonb,
    'Initial Setup'
  )
on conflict (collection_key) do nothing;

-- 7. Force PostgREST API to reload schema immediately
notify pgrst, 'reload schema';

-- Verification query (you should see 10 rows returned below!)
select collection_key, updated_by, updated_at
from public.ncss_portal_collections
order by collection_key;
