-- ZOOBI core enums. Nepal-first AI wingman.
do $$ begin
  create type public.chat_language as enum ('nepanglish', 'hindi_english', 'maithili_english');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.texting_vibe as enum ('roast', 'funny', 'flirty', 'cute', 'confident');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.plan_tier as enum ('free', 'premium');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('pending', 'active', 'past_due', 'canceled', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.generation_feature as enum ('screenshot', 'manual', 'pickup');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'canceled');
exception when duplicate_object then null; end $$;
