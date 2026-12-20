-- Applied to Supabase project scope-website (hjbhrdhqidfmkhlpomxk) on 2026-12-20.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organisation text check (organisation is null or char_length(organisation) <= 160),
  topic text not null default 'General question' check (char_length(topic) <= 80),
  message text not null check (char_length(trim(message)) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'replied', 'archived'))
);

comment on table public.contact_messages is 'Messages sent from the SCOPE website contact form. Insert-only for the public; read in the Supabase dashboard.';

create index contact_messages_created_at_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

create policy "Anyone can send a contact message"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (status = 'new');

revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, organisation, topic, message) on public.contact_messages to anon, authenticated;
