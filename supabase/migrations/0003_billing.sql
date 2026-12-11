create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan public.plan_tier not null default 'free',
  status public.subscription_status not null default 'pending',
  payment_provider text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  auto_renew boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_user_idx on public.subscriptions (user_id, status);

-- One live subscription per user, enforced by the database rather than by app code.
create unique index if not exists subscriptions_one_active_per_user
  on public.subscriptions (user_id) where status = 'active';

drop trigger if exists subscriptions_touch on public.subscriptions;
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  provider text not null check (provider in ('khalti', 'esewa')),
  transaction_id text not null,
  provider_payment_id text,
  plan_id text not null,
  amount numeric(10, 2) not null check (amount > 0),
  currency text not null default 'NPR' check (currency = 'NPR'),
  status public.payment_status not null default 'pending',
  raw jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Provider transaction ids are the idempotency key for money. Never activate twice.
create unique index if not exists payment_records_provider_txn
  on public.payment_records (provider, transaction_id);
create index if not exists payment_records_user_idx on public.payment_records (user_id, created_at desc);
