-- Let a news story show only its month and year (for events without an exact day).
alter table public.news_posts add column if not exists month_only boolean not null default false;
