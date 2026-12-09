-- Run once in Supabase Dashboard -> SQL Editor.
-- The service-role key is used only by the server and bypasses RLS.
create table if not exists public.app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

-- Intentionally no anon/authenticated policies. Only the server-side
-- service-role key may read or write this table.
create index if not exists app_state_updated_at_idx
  on public.app_state (updated_at desc);
