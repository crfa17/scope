-- SCOPE Mission Control: database schema, security rules and storage
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists public.profiles(
  id uuid primary key references auth.users on delete cascade,
  name text not null unique check (name in ('Chris','Ethan','Pranav','Ayush')),
  is_lead boolean not null default false,
  created_at timestamptz not null default now());

create table if not exists public.tasks(
  id uuid primary key default gen_random_uuid(),
  title text not null,
  assignee text not null check (assignee in ('Chris','Ethan','Pranav','Ayush','Everyone')),
  due date, notes text,
  status text not null default 'To do' check (status in ('To do','Doing','Done')),
  done_at timestamptz, done_by text,
  notified boolean not null default false,
  created_at timestamptz not null default now());

create table if not exists public.task_files(
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks on delete cascade,
  name text, url text not null, by_name text,
  created_at timestamptz not null default now());

create table if not exists public.black_points(
  id uuid primary key default gen_random_uuid(),
  member text not null check (member in ('Chris','Ethan','Pranav','Ayush')),
  reason text not null, given_by uuid default auth.uid(),
  notified boolean not null default false,
  created_at timestamptz not null default now());

create table if not exists public.reflections(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  did text not null, next text,
  created_at timestamptz not null default now());

create table if not exists public.reminders(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null, remind_at timestamptz not null,
  done boolean not null default false, sent boolean not null default false,
  created_at timestamptz not null default now());

create table if not exists public.news(
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, url text, date date not null default current_date,
  notified boolean not null default false,
  created_at timestamptz not null default now());

create table if not exists public.push_subs(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null unique, p256dh text not null, auth text not null,
  created_at timestamptz not null default now());

create table if not exists public.notify_state(k text primary key, v text);

create or replace function public.is_lead() returns boolean language sql stable security definer set search_path=public as
$$ select coalesce((select is_lead from public.profiles where id = auth.uid()), false) $$;
create or replace function public.my_name() returns text language sql stable security definer set search_path=public as
$$ select name from public.profiles where id = auth.uid() $$;

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.task_files enable row level security;
alter table public.black_points enable row level security;
alter table public.reflections enable row level security;
alter table public.reminders enable row level security;
alter table public.news enable row level security;
alter table public.push_subs enable row level security;
alter table public.notify_state enable row level security;

-- profiles: everyone on the team can see the roster; you can only create your own, never as a lead
create policy prof_read on public.profiles for select to authenticated using (true);
create policy prof_join on public.profiles for insert to authenticated with check (id = auth.uid() and is_lead = false);
create policy prof_lead on public.profiles for update to authenticated using (public.is_lead()) with check (true);
create policy prof_del on public.profiles for delete to authenticated using (public.is_lead());

-- tasks: all members read; leads create and delete; the assignee or a lead can update
create policy task_read on public.tasks for select to authenticated using (public.my_name() is not null);
create policy task_new on public.tasks for insert to authenticated with check (public.is_lead());
create policy task_upd on public.tasks for update to authenticated using (public.is_lead() or assignee = public.my_name() or assignee = 'Everyone') with check (true);
create policy task_del on public.tasks for delete to authenticated using (public.is_lead());

create policy file_read on public.task_files for select to authenticated using (public.my_name() is not null);
create policy file_new on public.task_files for insert to authenticated with check (by_name = public.my_name());
create policy file_del on public.task_files for delete to authenticated using (public.is_lead() or by_name = public.my_name());

-- black points: you see your own, leads see and manage all
create policy bp_read on public.black_points for select to authenticated using (public.is_lead() or member = public.my_name());
create policy bp_new on public.black_points for insert to authenticated with check (public.is_lead());
create policy bp_del on public.black_points for delete to authenticated using (public.is_lead());

-- reflections: everyone on the team can read (for the activity feed); you write your own
create policy refl_read on public.reflections for select to authenticated using (public.my_name() is not null);
create policy refl_new on public.reflections for insert to authenticated with check (user_id = auth.uid());
create policy refl_del on public.reflections for delete to authenticated using (user_id = auth.uid());

-- reminders and push subscriptions are private to each person
create policy rem_all on public.reminders for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sub_all on public.push_subs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy news_read on public.news for select to authenticated using (public.my_name() is not null);
create policy news_new on public.news for insert to authenticated with check (public.is_lead());
create policy news_del on public.news for delete to authenticated using (public.is_lead());

-- file uploads
insert into storage.buckets (id, name, public) values ('work', 'work', true) on conflict (id) do nothing;
create policy work_up on storage.objects for insert to authenticated with check (bucket_id = 'work' and public.my_name() is not null);
create policy work_read on storage.objects for select to authenticated using (bucket_id = 'work');
