create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- Admin access ----------
create table public.admin_allowlist (
  email extensions.citext primary key,
  added_at timestamptz not null default now()
);
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  email extensions.citext not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins a
    join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and u.email_confirmed_at is not null
  );
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.admin_allowlist where email = new.email::extensions.citext) then
    insert into public.admins (user_id, email) values (new.id, new.email) on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- When an email is added to the allowlist later, promote an existing account
create or replace function public.handle_allowlist_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.admins (user_id, email)
  select u.id, u.email from auth.users u where u.email::extensions.citext = new.email
  on conflict do nothing;
  return new;
end $$;
create trigger on_allowlist_insert after insert on public.admin_allowlist
  for each row execute function public.handle_allowlist_insert();

create or replace function public.handle_allowlist_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.admins where email = old.email;
  return old;
end $$;
create trigger on_allowlist_delete after delete on public.admin_allowlist
  for each row execute function public.handle_allowlist_delete();

-- ---------- Shared helpers ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Content ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 160),
  category text not null default 'Community Development',
  status text not null default 'active' check (status in ('active', 'completed')),
  summary text not null default '',
  body text not null default '',
  image_url text,
  raised numeric(14,2) not null default 0 check (raised >= 0),
  goal numeric(14,2) not null default 0 check (goal >= 0),
  location text not null default 'Ghana',
  featured boolean not null default true,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 200),
  category text not null default 'Update',
  excerpt text not null default '',
  body text not null default '',
  cover_url text,
  published boolean not null default true,
  published_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text not null default '',
  alt text not null default '',
  wide boolean not null default false,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  photo_url text,
  bio text not null default '',
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger touch_projects before update on public.projects for each row execute function public.touch_updated_at();
create trigger touch_news before update on public.news_posts for each row execute function public.touch_updated_at();
create trigger touch_gallery before update on public.gallery_items for each row execute function public.touch_updated_at();
create trigger touch_team before update on public.team_members for each row execute function public.touch_updated_at();
create trigger touch_settings before update on public.site_settings for each row execute function public.touch_updated_at();

-- ---------- Submissions ----------
create table public.donations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('OWF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  name text not null check (char_length(name) between 1 and 160),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  amount numeric(14,2) not null check (amount >= 1 and amount <= 10000000),
  currency text not null default 'GHS' check (currency in ('GHS', 'USD')),
  frequency text not null default 'one-time' check (frequency in ('one-time', 'monthly')),
  method text not null default 'momo' check (method in ('momo', 'card', 'paypal', 'bank')),
  designation text check (char_length(designation) <= 200),
  anonymous boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'pledged')),
  provider_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.volunteers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  location text check (char_length(location) <= 160),
  interests text[] not null default '{}',
  availability text check (char_length(availability) <= 120),
  message text check (char_length(message) <= 4000),
  status text not null default 'new' check (status in ('new', 'contacted', 'active', 'archived')),
  created_at timestamptz not null default now()
);

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  organization text not null check (char_length(organization) between 1 and 200),
  contact_name text not null check (char_length(contact_name) between 1 and 160),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  partnership_type text check (char_length(partnership_type) <= 120),
  message text check (char_length(message) <= 4000),
  status text not null default 'new' check (status in ('new', 'in-talks', 'partner', 'archived')),
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  subject text check (char_length(subject) <= 200),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email extensions.citext not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  created_at timestamptz not null default now()
);

create index on public.donations (created_at desc);
create index on public.volunteers (created_at desc);
create index on public.partnerships (created_at desc);
create index on public.contact_messages (created_at desc);
create index on public.newsletter_subscribers (created_at desc);
create index on public.projects (published, sort);
create index on public.news_posts (published, published_at desc);
create index on public.gallery_items (published, sort);

-- ---------- Row level security ----------
alter table public.admin_allowlist enable row level security;
alter table public.admins enable row level security;
alter table public.projects enable row level security;
alter table public.news_posts enable row level security;
alter table public.gallery_items enable row level security;
alter table public.team_members enable row level security;
alter table public.site_settings enable row level security;
alter table public.donations enable row level security;
alter table public.volunteers enable row level security;
alter table public.partnerships enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;

create policy "admins manage allowlist" on public.admin_allowlist for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read admins" on public.admins for select to authenticated using ((select public.is_admin()));

-- Content: everyone reads published rows, admins do everything
create policy "public reads published projects" on public.projects for select to anon, authenticated using (published or (select public.is_admin()));
create policy "admins write projects" on public.projects for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "public reads published news" on public.news_posts for select to anon, authenticated using (published or (select public.is_admin()));
create policy "admins write news" on public.news_posts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "public reads published gallery" on public.gallery_items for select to anon, authenticated using (published or (select public.is_admin()));
create policy "admins write gallery" on public.gallery_items for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "public reads published team" on public.team_members for select to anon, authenticated using (published or (select public.is_admin()));
create policy "admins write team" on public.team_members for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "public reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "admins write settings" on public.site_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Submissions: anyone can submit (with safe defaults), only admins can read or change them
create policy "anyone donates" on public.donations for insert to anon, authenticated
  with check (status in ('pending', 'pledged') and paid_at is null and provider_reference is null);
create policy "admins manage donations" on public.donations for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "anyone volunteers" on public.volunteers for insert to anon, authenticated with check (status = 'new');
create policy "admins manage volunteers" on public.volunteers for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "anyone partners" on public.partnerships for insert to anon, authenticated with check (status = 'new');
create policy "admins manage partnerships" on public.partnerships for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "anyone messages" on public.contact_messages for insert to anon, authenticated with check (status = 'new');
create policy "admins manage messages" on public.contact_messages for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "anyone subscribes" on public.newsletter_subscribers for insert to anon, authenticated with check (status = 'subscribed');
create policy "admins manage subscribers" on public.newsletter_subscribers for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Payment confirmation (called by the server's Paystack webhook) ----------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.secrets (key text primary key, value text not null);
insert into private.secrets (key, value) values ('webhook_token', encode(extensions.gen_random_bytes(32), 'hex'));

create or replace function public.confirm_donation(p_reference text, p_amount numeric, p_provider_ref text, p_status text, p_token text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  if p_token is null or p_token <> (select value from private.secrets where key = 'webhook_token') then
    raise exception 'invalid token';
  end if;
  if p_status not in ('paid', 'failed') then raise exception 'invalid status'; end if;
  update public.donations
     set status = p_status,
         provider_reference = p_provider_ref,
         paid_at = case when p_status = 'paid' then now() else null end
   where reference = p_reference
     and (p_status <> 'paid' or amount <= p_amount)
     and status <> 'paid';
  get diagnostics ok = row_count;
  return ok;
end $$;
revoke all on function public.confirm_donation(text, numeric, text, text, text) from public;
grant execute on function public.confirm_donation(text, numeric, text, text, text) to anon, authenticated;

-- Public totals for the site (no personal data)
create or replace function public.donation_summary() returns table (paid_total numeric, supporters bigint)
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount) filter (where status = 'paid'), 0), count(*) filter (where status = 'paid')
  from public.donations;
$$;
grant execute on function public.donation_summary() to anon, authenticated;

-- ---------- Media storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','image/avif','image/gif','video/mp4','video/webm'])
on conflict (id) do nothing;

create policy "admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "admins update media" on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
