-- Aurum JEE Mains database schema
-- Run once in the Supabase SQL Editor. Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (char_length(email) between 3 and 254),
  created_at timestamptz not null default now()
);

create table if not exists public.formulas (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (subject in ('Physics', 'Chemistry', 'Maths')),
  chapter text not null check (char_length(trim(chapter)) between 1 and 120),
  title text not null check (char_length(trim(title)) between 1 and 160),
  formula text not null check (char_length(trim(formula)) between 1 and 1000),
  note text not null default '' check (char_length(note) <= 600),
  level text not null default 'Main + Advanced'
    check (level in ('Main', 'Advanced', 'Main + Advanced')),
  published boolean not null default true,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists formulas_subject_chapter_idx
  on public.formulas (subject, chapter);
create index if not exists formulas_published_idx
  on public.formulas (published, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists formulas_set_updated_at on public.formulas;
create trigger formulas_set_updated_at
before update on public.formulas
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users a where a.user_id = auth.uid()
  );
$$;

alter table public.admin_users enable row level security;
alter table public.formulas enable row level security;

revoke all on public.admin_users from anon, authenticated;
revoke all on public.formulas from anon, authenticated;
grant select on public.formulas to anon, authenticated;
grant insert, update, delete on public.formulas to authenticated;

drop policy if exists "admins can read admin list" on public.admin_users;
create policy "admins can read admin list"
on public.admin_users for select to authenticated
using (public.is_admin());

drop policy if exists "public can read published formulas" on public.formulas;
create policy "public can read published formulas"
on public.formulas for select to anon, authenticated
using (published = true or public.is_admin());

drop policy if exists "admins can insert formulas" on public.formulas;
create policy "admins can insert formulas"
on public.formulas for insert to authenticated
with check (public.is_admin());

drop policy if exists "admins can update formulas" on public.formulas;
create policy "admins can update formulas"
on public.formulas for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins can delete formulas" on public.formulas;
create policy "admins can delete formulas"
on public.formulas for delete to authenticated
using (public.is_admin());
