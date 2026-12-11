create table if not exists public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature public.generation_feature not null,
  usage_date date not null default ((now() at time zone 'Asia/Kathmandu')::date),
  usage_count integer not null default 0 check (usage_count >= 0),
  updated_at timestamptz not null default now()
);

create unique index if not exists usage_records_day_unique
  on public.usage_records (user_id, feature, usage_date);

-- One row per client request id: this is what makes double-taps and retries free.
create table if not exists public.generation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  request_id text not null,
  feature public.generation_feature not null,
  usage_date date not null default ((now() at time zone 'Asia/Kathmandu')::date),
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  created_at timestamptz not null default now()
);

create unique index if not exists generation_requests_unique
  on public.generation_requests (user_id, request_id);

-- Deliberately stores no conversation text and no images: only what was generated, how, and when.
create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature public.generation_feature not null,
  language public.chat_language not null,
  texting_vibe public.texting_vibe[] not null default '{}',
  model text,
  created_at timestamptz not null default now()
);

create index if not exists generation_history_user_idx
  on public.generation_history (user_id, created_at desc);
