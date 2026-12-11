-- Curated pickup lines.
--
-- Pickup lines are content, not a model call: the same six categories have a
-- finite, hand-written answer set, so serving them from a table is instant,
-- free, deterministic and never repeats itself inside one draw. Screenshots and
-- manual text still go to the model — those genuinely need it.
--
-- The table is locked. Users only ever see lines through draw_pickup_lines(),
-- which runs the same quota RPC as the AI path, so "10 a day" stays true and the
-- usage meter keeps moving.

create table if not exists public.pickup_lines (
  id uuid primary key default gen_random_uuid(),
  language chat_language not null default 'nepanglish',
  category text not null check (category in ('funny', 'flirty', 'cute', 'bold', 'smooth', 'instagram')),
  line text not null,
  angle text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (language, category, line)
);

create index if not exists pickup_lines_draw_idx
  on public.pickup_lines (language, category) where is_active;

alter table public.pickup_lines enable row level security;
revoke all on public.pickup_lines from anon, authenticated;

-- One draw = one quota unit. Returns one row per line, or a single row carrying
-- the refusal (outcome <> 'reserved') so the client can show the paywall.
create or replace function public.draw_pickup_lines(
  p_request_id text,
  p_language chat_language default 'nepanglish',
  p_category text default 'flirty',
  p_count integer default 6
)
returns table (
  outcome text,
  used integer,
  daily_limit integer,
  plan plan_tier,
  line text,
  angle text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  reservation record;
  want integer := least(greatest(coalesce(p_count, 6), 1), 8);
  picked_lines text[];
  picked_angles text[];
begin
  if auth.uid() is null then
    return query select 'unauthenticated'::text, 0, 0, 'free'::plan_tier, null::text, null::text;
    return;
  end if;

  select * into reservation from public.reserve_generation('pickup', p_request_id);

  if reservation.outcome is distinct from 'reserved' then
    return query
      select reservation.outcome, reservation.used, reservation.daily_limit, reservation.plan, null::text, null::text;
    return;
  end if;

  -- Exact language + category first, then anything in that language, then any
  -- line at all, so a thin category can never come back empty.
  with pool as (
    select l.line, l.angle, l.language,
      case
        when l.language = p_language and l.category = p_category then 1
        when l.language = p_language then 2
        else 3
      end as pri
    from public.pickup_lines l
    where l.is_active
  ),
  chosen as (
    select pool.line, pool.angle from pool order by pool.pri, random() limit want
  )
  select array_agg(chosen.line), array_agg(chosen.angle)
    into picked_lines, picked_angles
    from chosen;

  if coalesce(array_length(picked_lines, 1), 0) = 0 then
    perform public.finalize_generation(p_request_id, 'failed', null, '{}'::texting_vibe[], null);
    return query
      select 'unavailable'::text, reservation.used, reservation.daily_limit, reservation.plan, null::text, null::text;
    return;
  end if;

  perform public.finalize_generation(p_request_id, 'succeeded', p_language, '{}'::texting_vibe[], 'library');

  return query
    select 'reserved'::text, reservation.used, reservation.daily_limit, reservation.plan, t.line, t.angle
    from unnest(picked_lines, picked_angles) as t(line, angle);
end;
$$;

revoke all on function public.draw_pickup_lines(text, chat_language, text, integer) from anon;
grant execute on function public.draw_pickup_lines(text, chat_language, text, integer) to authenticated;

insert into public.pickup_lines (language, category, line, angle) values
-- Nepanglish · funny
('nepanglish', 'funny', 'timi online hune bitikkai mero phone ma notification aaucha, wifi le pani chincha', 'delusional tech'),
('nepanglish', 'funny', 'ma timlai impress garna google gareko thiye, result ma timi nai aayeu', 'google result'),
('nepanglish', 'funny', 'timro smile dekhda mero caffeine ko kaam sakiyo', 'smile > coffee'),
('nepanglish', 'funny', 'ma pickup line lekhnu bhanda pahila timro naam soche, ani line birsinchhu', 'honest fail'),
('nepanglish', 'funny', 'timro story herda 10 minute bitiyo, ma jhandai stalker bhandai thiye', 'self aware'),
('nepanglish', 'funny', 'date ma jaam? ma ramro dekhinchhu, tara timi agadi nervous hunchhu', 'nervous ask'),
-- Nepanglish · flirty
('nepanglish', 'flirty', 'timro naam socherah mero din ramro huncha, k ho yo magic', 'name magic'),
('nepanglish', 'flirty', 'ma timlai herda sathi haru bhanchan "yo ta faseko ho"', 'caught staring'),
('nepanglish', 'flirty', 'timro message ko wait ma ma phone heri baschhu, deadline birsinchhu', 'waiting text'),
('nepanglish', 'flirty', 'ek coffee hoina, timro satma pura din chahiye', 'more than coffee'),
('nepanglish', 'flirty', 'timro haso le mero guard tordiyo, aaja bata ma timrai chhu', 'guard down'),
('nepanglish', 'flirty', 'timi jastai manche sanga kura garda maile flirt garnu nai pardaina', 'natural flirt'),
-- Nepanglish · cute
('nepanglish', 'cute', 'bihana uthera pehilo kaam: timro message check', 'morning ritual'),
('nepanglish', 'cute', 'timlai "k gardai chau" sodhna man lagyo, tara reason chahiyena', 'no reason'),
('nepanglish', 'cute', 'timro photo ma light ramro cha, tara timro haso le jeetyo', 'smile wins'),
('nepanglish', 'cute', 'malai thaha chha timi busy chau, tara 2 second ko reply diye hunthyo', 'two seconds'),
('nepanglish', 'cute', 'aaja mausam ramro cha, timlai ghumna lagnu man lagyo', 'walk invite'),
('nepanglish', 'cute', 'timro naam mero phone ma save gareko chhu, heart emoji sang', 'saved with heart'),
-- Nepanglish · bold
('nepanglish', 'bold', 'ma direct bhanchhu: timlai date ma lagaidinchhu, k bhanchhau', 'direct ask'),
('nepanglish', 'bold', 'timro story reply garna 3 din soche, aaja bold bhayi', 'three days'),
('nepanglish', 'bold', 'ma timlai impress garna naatak gardina, timi k ho tyo bhanideu', 'no act'),
('nepanglish', 'bold', 'timro number dinus, ma text garchhu, timi reply garne hope ma', 'number ask'),
('nepanglish', 'bold', 'malai timi man parcha, yo line ma no twist cha', 'plain truth'),
('nepanglish', 'bold', 'bholi free chhau? ma 7 baje aauchhu, haina bhane bhanideu', 'fixed plan'),
-- Nepanglish · smooth
('nepanglish', 'smooth', 'timro naam ramro cha, tara timro kura garda jhan ramro lagcha', 'better talking'),
('nepanglish', 'smooth', 'ma timlai compliment dinu bhanda, timro din banau na bhanchu', 'make day'),
('nepanglish', 'smooth', 'timro satma chup basda pani boring hudaina, interesting kura ho', 'silence ok'),
('nepanglish', 'smooth', 'timro energy le mero lazy din lai pani uthayera lyauncha', 'energy lift'),
('nepanglish', 'smooth', 'kura gardai gardai time birsinchhu, timro galti ho', 'your fault'),
('nepanglish', 'smooth', 'timlai "hey" bhandina, sidhai: timro aaja ko din kasto bhayo', 'better opener'),
-- Nepanglish · instagram
('nepanglish', 'instagram', 'story ma tyo chai ko cup le malai invite gareko jasto lagyo', 'tea invite'),
('nepanglish', 'instagram', 'yo angle ma timro photo ramro cha, tara story ko spot chai k ho', 'spot ask'),
('nepanglish', 'instagram', 'story herna matra aaye, tara comment garnu paryo', 'comment drop'),
('nepanglish', 'instagram', 'timro playlist share gara na, ma aafno din bigarna tayar chhu', 'playlist ask'),
('nepanglish', 'instagram', 'yo ghumeko thau kun ho? malai pani lagnu chha, timro satma', 'place + you'),
('nepanglish', 'instagram', 'story ko reaction ma heart matra pathaudina, kura ni garchhu', 'more than heart'),
-- Hindi-English · funny
('hindi_english', 'funny', 'tumhari story dekh ke laga, mera weekend plan ban gaya', 'weekend plan'),
('hindi_english', 'funny', 'maine tumhe impress karne ke liye google kiya, aur wahi tum aa gaye', 'google joke'),
('hindi_english', 'funny', 'tumhari smile dekh ke mera chai thanda ho gaya', 'cold tea'),
('hindi_english', 'funny', 'mujhe pickup line banani nahi aati, isliye seedha tumse baat kar raha hoon', 'no lines'),
-- Hindi-English · flirty
('hindi_english', 'flirty', 'tumhara naam lete hi mera mood set ho jata hai', 'mood set'),
('hindi_english', 'flirty', 'ek coffee nahi, tumhare saath poora din chahiye', 'whole day'),
('hindi_english', 'flirty', 'tumse baat karte hue time ka pata hi nahi chalta', 'lost time'),
('hindi_english', 'flirty', 'tumhare ek message pe mera poora din ban jata hai', 'one message'),
-- Hindi-English · cute
('hindi_english', 'cute', 'subah uth ke pehla kaam: tumhara message check karna', 'morning first'),
('hindi_english', 'cute', 'tum busy ho, main samajhta hoon, bas 2 second ka reply chahiye', 'two seconds'),
('hindi_english', 'cute', 'aaj mausam achha hai, tumhare saath chalne ka mann hai', 'walk invite'),
('hindi_english', 'cute', 'tumhare bina group chat boring lagti hai', 'group boring'),
-- Hindi-English · bold
('hindi_english', 'bold', 'seedhi baat: tumhare saath ek date chahiye, haan ya na', 'direct ask'),
('hindi_english', 'bold', 'main impress karne ka natak nahi karta, jo hoon wahi hoon', 'no act'),
('hindi_english', 'bold', 'tumhara number do, main text karta hoon, bas reply kar dena', 'number ask'),
('hindi_english', 'bold', 'tum mujhe pasand ho, isme koi twist nahi hai', 'plain truth'),
-- Hindi-English · smooth
('hindi_english', 'smooth', 'tumhara naam achha hai, par tumse baat karke aur achha lagta hai', 'better talking'),
('hindi_english', 'smooth', 'tumhari energy se mera lazy din bhi active ho jata hai', 'energy lift'),
('hindi_english', 'smooth', 'tumhare saath chup baithna bhi boring nahi lagta', 'silence ok'),
('hindi_english', 'smooth', '"hey" nahi likhunga, seedha: aaj ka din kaisa raha', 'better opener'),
-- Hindi-English · instagram
('hindi_english', 'instagram', 'story ki chai ne mujhe invite kiya lagta hai', 'tea invite'),
('hindi_english', 'instagram', 'yeh jagah kahan hai? mujhe bhi jaana hai, tumhare saath', 'place + you'),
('hindi_english', 'instagram', 'playlist share karo na, apna din kharab karne ke liye tayyar hoon', 'playlist ask'),
('hindi_english', 'instagram', 'reaction mein sirf heart nahi, baat bhi karunga', 'more than heart'),
-- Maithili-English · funny
('maithili_english', 'funny', 'tohar story dekh ke lagait chhi, mero weekend plan ban gel', 'weekend plan'),
('maithili_english', 'funny', 'tohre impress karab lag google keliyau, tohre hi aab gel', 'google joke'),
('maithili_english', 'funny', 'tohar smile dekh ke mero chai thanda ho gel', 'cold tea'),
('maithili_english', 'funny', 'pickup line banaba nahi aabaithi, tai seedha tohre se baat karait chhi', 'no lines'),
-- Maithili-English · flirty
('maithili_english', 'flirty', 'tohar naam lete hi mero mood set ho jait achhi', 'mood set'),
('maithili_english', 'flirty', 'ek coffee nahi, tohre sang poora din chahi', 'whole day'),
('maithili_english', 'flirty', 'tohre se baat karte samay ke pata nahi lagait achhi', 'lost time'),
('maithili_english', 'flirty', 'tohar ek message pe mero poora din ban jait achhi', 'one message'),
-- Maithili-English · cute
('maithili_english', 'cute', 'bhinsar uthi pehlo kaam: tohar message check karab', 'morning first'),
('maithili_english', 'cute', 'tohre busy chhau, bujhait chhi, bas 2 second reply deu', 'two seconds'),
('maithili_english', 'cute', 'aaj mausam neek chhi, tohre sang ghumab lagait achhi', 'walk invite'),
('maithili_english', 'cute', 'tohre bina group chat boring lagait achhi', 'group boring'),
-- Maithili-English · bold
('maithili_english', 'bold', 'seedha baat: tohre sang ek date chahi, haan ki na', 'direct ask'),
('maithili_english', 'bold', 'impress karab natak nahi karait chhi, jo chhi wahi chhi', 'no act'),
('maithili_english', 'bold', 'tohar number deu, text karab, bas reply kar deu', 'number ask'),
('maithili_english', 'bold', 'tohre pasand aaib gel, isme kono twist nahi chhi', 'plain truth'),
-- Maithili-English · smooth
('maithili_english', 'smooth', 'tohar naam neek chhi, par tohre se baat kar ke aur neek lagait achhi', 'better talking'),
('maithili_english', 'smooth', 'tohar energy se mero lazy din pani active ho jaait achhi', 'energy lift'),
('maithili_english', 'smooth', 'tohre sang chup baithab pani boring nahi lagait achhi', 'silence ok'),
('maithili_english', 'smooth', '"hey" nahi likhab, seedha: aaj ke din kaisan rahal', 'better opener'),
-- Maithili-English · instagram
('maithili_english', 'instagram', 'story ki chai hemme invite kelk lagait achhi', 'tea invite'),
('maithili_english', 'instagram', 'yi jagah kate chhi? hemme jaab chahi, tohre sang', 'place + you'),
('maithili_english', 'instagram', 'playlist share karu na, apna din kharab karab taiyar chhi', 'playlist ask'),
('maithili_english', 'instagram', 'reaction me sirf heart nahi, baat pani karab', 'more than heart')
on conflict (language, category, line) do nothing;
