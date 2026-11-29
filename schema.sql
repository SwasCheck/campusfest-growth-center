-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One shared row holds the team's Actions board, threshold overrides and planner settings.
create table if not exists public.growth_state (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.growth_state enable row level security;

-- Demo policy: anyone holding the public anon key may read and write the single row "shared".
-- Fine for an assignment demo with no personal data; tighten (auth) before real use.
drop policy if exists "demo read" on public.growth_state;
drop policy if exists "demo insert" on public.growth_state;
drop policy if exists "demo update" on public.growth_state;
create policy "demo read"   on public.growth_state for select using (id = 'shared');
create policy "demo insert" on public.growth_state for insert with check (id = 'shared');
create policy "demo update" on public.growth_state for update using (id = 'shared') with check (id = 'shared');
