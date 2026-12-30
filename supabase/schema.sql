-- RatioPrima: esquema opcional de sincronización en la nube (Supabase Postgres)
-- Ejecutar en el SQL Editor de tu proyecto Supabase.

create table if not exists public.ratioprima_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.ratioprima_progress enable row level security;

create or replace function public.ratioprima_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_ratioprima_progress_updated_at on public.ratioprima_progress;
create trigger trg_ratioprima_progress_updated_at
before update on public.ratioprima_progress
for each row
execute function public.ratioprima_touch_updated_at();

drop policy if exists "ratioprima_progress_select_own" on public.ratioprima_progress;
create policy "ratioprima_progress_select_own"
  on public.ratioprima_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "ratioprima_progress_insert_own" on public.ratioprima_progress;
create policy "ratioprima_progress_insert_own"
  on public.ratioprima_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "ratioprima_progress_update_own" on public.ratioprima_progress;
create policy "ratioprima_progress_update_own"
  on public.ratioprima_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
