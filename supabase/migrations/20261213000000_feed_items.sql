-- Feed items: noticias y eventos curados por el agente de feed
create table if not exists feed_items (
  id           uuid primary key default gen_random_uuid(),
  category     text not null check (category in ('deporte','salud','evento','news')),
  title        text not null,
  content      text,
  source_url   text,
  image_url    text,
  country_codes text[] default '{}',   -- empty = global (everyone sees it)
  region       text default 'global',  -- 'global' | 've' | 'es' | 'mx' | 'co' | etc.
  source_name  text,
  published_at timestamptz not null default now(),
  expires_at   timestamptz,
  created_at   timestamptz not null default now()
);

-- Unique on title + date to avoid duplicates on re-runs
create unique index if not exists feed_items_title_date_idx
  on feed_items (lower(title), CAST(published_at AT TIME ZONE 'UTC' AS date));

-- RLS: anyone authenticated can read; only service role can write
alter table feed_items enable row level security;

create policy "Authed users can read feed_items"
  on feed_items for select
  to authenticated
  using (true);

-- Index for fast country + date queries
create index if not exists feed_items_region_published_idx
  on feed_items (region, published_at desc);

create index if not exists feed_items_country_codes_idx
  on feed_items using gin (country_codes);
