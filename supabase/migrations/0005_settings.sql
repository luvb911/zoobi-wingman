create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

drop trigger if exists app_settings_touch on public.app_settings;
create trigger app_settings_touch before update on public.app_settings
  for each row execute function public.touch_updated_at();

insert into public.app_settings (setting_key, setting_value) values
  ('limits', '{
    "free":    {"screenshot": 3,   "pickup": 10,  "manual": 0},
    "premium": {"screenshot": 100, "pickup": 200, "manual": 100}
  }'::jsonb),
  ('pricing', '{
    "currency": "NPR",
    "is_draft": true,
    "note": "Draft launch pricing. Editable in Admin > Pricing before any public launch.",
    "plans": [
      {"id": "premium_monthly", "label": "Monthly", "amount_npr": 249,  "days": 30},
      {"id": "premium_yearly",  "label": "Yearly",  "amount_npr": 1999, "days": 365, "badge": "Best value"}
    ]
  }'::jsonb),
  ('languages', '{
    "enabled": ["nepanglish", "hindi_english", "maithili_english"]
  }'::jsonb),
  ('ai', '{
    "provider": "openai_compatible",
    "text_model": "gpt-4o-mini",
    "vision_model": "gpt-4o-mini",
    "max_output_tokens": 700
  }'::jsonb),
  ('features', '{
    "manual_text_enabled": true,
    "pickup_enabled": true,
    "screenshot_enabled": true
  }'::jsonb)
on conflict (setting_key) do nothing;
