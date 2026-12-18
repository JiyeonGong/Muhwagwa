-- 친구 기능: 친구 코드로 친구 맺기, 친구 정원 구경, 응원 보내기, 같은 7일 도전 함께하기.
-- 원칙
--   · 새 표(friendships, cheers, invites)는 앱에서 직접 읽고 쓸 수 없다. 아래 함수로만 다룬다.
--   · 친구에게 보이는 것: 별명, 목표 이름, 매일 할 일, 체크한 날짜, 딴 무화과 수.
--     실명·이메일·"할 시간" 메모·알림 시간은 보이지 않는다.
--   · 응원은 정해진 문구 중에서만 고른다 (자유 글 없음). 한 친구에게 하루 한 번.
--   · 날짜 기준은 한국 시간.

-- 오늘 (한국 시간) --------------------------------------------------------
create function public.today_kst() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Seoul')::date
$$;

-- 친구 코드: 헷갈리는 글자(0/O, 1/I)를 뺀 6자리 -----------------------------
create function public.new_friend_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;

alter table public.profiles
  add column nickname text check (char_length(btrim(nickname)) between 1 and 12),
  add column friend_code text not null unique default public.new_friend_code();

-- 친구 코드는 앱에서 마음대로 바꿀 수 없다 (reset_friend_code로만)
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, full_name, consented_at, nickname) on public.profiles to authenticated;
grant update (id, full_name, consented_at, nickname) on public.profiles to authenticated;

-- 함께하는 도전: 같은 together_id를 가진 도전끼리 서로의 체크를 본다
alter table public.challenges add column together_id uuid;
create index challenges_together on public.challenges (together_id) where together_id is not null;

-- 표 ---------------------------------------------------------------------
-- 친구 관계는 양쪽 방향으로 한 줄씩 넣는다
create table public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);

create table public.cheers (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('cheer', 'clap', 'proud', 'together')),
  day date not null default public.today_kst(),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (from_id, to_id, day)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,  -- 초대한 사람의 도전
  created_at timestamptz not null default now(),
  answer text check (answer in ('accepted', 'declined')),
  unique (challenge_id, to_id)
);

alter table public.friendships enable row level security;
alter table public.cheers enable row level security;
alter table public.invites enable row level security;
revoke all on public.friendships, public.cheers, public.invites from anon, authenticated;

-- 도우미 (앱에서 직접 부르지 않음) ------------------------------------------
create function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.user_id = (select auth.uid()) and f.friend_id = other
  )
$$;

create function public.checked_dates(challenge uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(k.date order by k.date), '[]'::jsonb)
  from public.checkins k where k.challenge_id = challenge and not k.deleted
$$;

-- 한 사람의 정원: 목표마다 이름, 딴 무화과 수, 진행 중인 도전
create function public.garden_of(owner uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'title', g.title,
    'fruits', (select count(*) from public.challenges c
               where c.goal_id = g.id and not c.deleted and c.finished_at is not null),
    'active', (select jsonb_build_object(
                 'id', c.id, 'action', c.action, 'start_date', c.start_date,
                 'together_id', c.together_id, 'checked', public.checked_dates(c.id))
               from public.challenges c
               where c.goal_id = g.id and not c.deleted and c.finished_at is null
               order by c.created_at desc limit 1)
  ) order by g.created_at), '[]'::jsonb)
  from public.goals g where g.user_id = owner and not g.deleted
$$;

revoke all on function public.new_friend_code(), public.is_friend(uuid),
  public.checked_dates(uuid), public.garden_of(uuid) from public, anon, authenticated;

-- 앱이 부르는 함수 ----------------------------------------------------------

-- 내 별명과 친구 코드 (프로필이 없으면 만든다)
create function public.my_friend_profile() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.profiles;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  insert into public.profiles (id) values (me) on conflict (id) do nothing;
  select * into p from public.profiles where id = me;
  return jsonb_build_object('nickname', p.nickname, 'friend_code', p.friend_code);
end $$;

create function public.reset_friend_code() returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  update public.profiles set friend_code = public.new_friend_code() where id = me returning friend_code into code;
  return code;
end $$;

-- 친구 코드로 친구 맺기 (서로 친구가 된다)
create function public.add_friend(code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); them public.profiles;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select * into them from public.profiles
  where friend_code = upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'));
  if not found then raise exception 'code_not_found'; end if;
  if them.id = me then raise exception 'own_code'; end if;
  if (select count(*) from public.friendships where user_id = me) >= 50 then
    raise exception 'too_many_friends';
  end if;
  insert into public.friendships (user_id, friend_id) values (me, them.id), (them.id, me)
  on conflict do nothing;
  return jsonb_build_object('id', them.id, 'nickname', coalesce(them.nickname, '친구'));
end $$;

-- 친구 끊기: 양쪽 관계와 아직 답하지 않은 초대를 지운다
create function public.remove_friend(friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  delete from public.friendships
  where (user_id = me and friend_id = friend) or (user_id = friend and friend_id = me);
  delete from public.invites
  where answer is null and ((from_id = me and to_id = friend) or (from_id = friend and to_id = me));
end $$;

-- 친구들의 정원
create function public.friend_gardens() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'nickname', coalesce(p.nickname, '친구'),
    'since', f.created_at,
    'cheered_today', exists (select 1 from public.cheers c
                             where c.from_id = f.user_id and c.to_id = p.id and c.day = public.today_kst()),
    'goals', public.garden_of(p.id)
  ) order by f.created_at), '[]'::jsonb)
  from public.friendships f join public.profiles p on p.id = f.friend_id
  where f.user_id = (select auth.uid())
$$;

-- 응원 보내기: 정해진 문구(kind) 중 하나, 한 친구에게 하루 한 번
create function public.send_cheer(friend uuid, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if not public.is_friend(friend) then raise exception 'not_friend'; end if;
  insert into public.cheers (from_id, to_id, kind) values (me, friend, kind);
exception when unique_violation then
  raise exception 'already_cheered';
end $$;

-- 7일 도전에 친구 초대. 앱이 먼저 도전에 together_id를 넣고 올린 뒤 부른다.
create function public.invite_friend(challenge uuid, friend uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.challenges;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if not public.is_friend(friend) then raise exception 'not_friend'; end if;
  select * into c from public.challenges
  where id = challenge and user_id = me and not deleted and finished_at is null;
  if not found then raise exception 'challenge_not_found'; end if;
  if c.together_id is null then raise exception 'not_synced'; end if;
  if c.start_date + 7 <= public.today_kst() then raise exception 'challenge_over'; end if;
  if exists (select 1 from public.challenges x
             where x.user_id = friend and x.together_id = c.together_id and not x.deleted) then
    raise exception 'already_joined';
  end if;
  insert into public.invites (from_id, to_id, challenge_id) values (me, friend, challenge)
  on conflict (challenge_id, to_id) do update set answer = null, created_at = now()
  where public.invites.answer = 'declined';
end $$;

-- 받은 응원(아직 안 본 것)과 답하지 않은 초대
create function public.my_inbox() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cheers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'from_id', c.from_id, 'nickname', coalesce(p.nickname, '친구'),
        'kind', c.kind, 'created_at', c.created_at) order by c.created_at desc), '[]'::jsonb)
      from public.cheers c left join public.profiles p on p.id = c.from_id
      where c.to_id = (select auth.uid()) and c.seen_at is null),
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'from_id', i.from_id, 'nickname', coalesce(p.nickname, '친구'),
        'goal_title', g.title, 'action', ch.action, 'start_date', ch.start_date,
        'together_id', ch.together_id) order by i.created_at), '[]'::jsonb)
      from public.invites i
      join public.challenges ch on ch.id = i.challenge_id and not ch.deleted and ch.finished_at is null
      join public.goals g on g.id = ch.goal_id
      left join public.profiles p on p.id = i.from_id
      where i.to_id = (select auth.uid()) and i.answer is null
        and ch.start_date + 7 > public.today_kst()
        and public.is_friend(i.from_id))
  )
$$;

create function public.mark_cheers_seen() returns void
language sql security definer set search_path = '' as $$
  update public.cheers set seen_at = now() where to_id = (select auth.uid()) and seen_at is null
$$;

-- 초대에 답하기. 같이 하기로 했으면 앱이 먼저 같은 together_id로 도전을 만든다.
create function public.answer_invite(invite uuid, accept boolean) returns void
language sql security definer set search_path = '' as $$
  update public.invites set answer = case when accept then 'accepted' else 'declined' end
  where id = invite and to_id = (select auth.uid())
$$;

-- 함께하는 도전의 다른 사람들 (내 진행 중인 도전마다, 친구인 사람만)
create function public.together_members() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'together_id', o.together_id, 'user_id', o.user_id,
    'nickname', coalesce(p.nickname, '친구'), 'checked', public.checked_dates(o.id)
  ) order by o.created_at), '[]'::jsonb)
  from public.challenges mine
  join public.challenges o on o.together_id = mine.together_id and o.user_id <> mine.user_id
                          and not o.deleted and o.finished_at is null
  left join public.profiles p on p.id = o.user_id
  where mine.user_id = (select auth.uid()) and mine.together_id is not null
    and not mine.deleted and mine.finished_at is null
    and public.is_friend(o.user_id)
$$;

revoke all on function public.my_friend_profile(), public.reset_friend_code(), public.add_friend(text),
  public.remove_friend(uuid), public.friend_gardens(), public.send_cheer(uuid, text),
  public.invite_friend(uuid, uuid), public.my_inbox(), public.mark_cheers_seen(),
  public.answer_invite(uuid, boolean), public.together_members() from public, anon;
grant execute on function public.my_friend_profile(), public.reset_friend_code(), public.add_friend(text),
  public.remove_friend(uuid), public.friend_gardens(), public.send_cheer(uuid, text),
  public.invite_friend(uuid, uuid), public.my_inbox(), public.mark_cheers_seen(),
  public.answer_invite(uuid, boolean), public.together_members() to authenticated;

-- 테스트 사용 현황에 친구·응원 수 추가 ----------------------------------------
create or replace view public.usage_summary
with (security_invoker = true) as
select
  u.id as user_id,
  p.full_name,
  u.created_at as joined_at,
  u.last_sign_in_at,
  (select count(*) from public.goals g where g.user_id = u.id and not g.deleted) as goals,
  (select count(*) from public.challenges c where c.user_id = u.id and not c.deleted) as challenges_started,
  (select count(*) from public.challenges c where c.user_id = u.id and not c.deleted and c.finished_at is not null) as challenges_finished,
  (select count(*) from public.checkins k where k.user_id = u.id and not k.deleted) as checkins,
  (select max(k.date) from public.checkins k where k.user_id = u.id and not k.deleted) as last_checkin_date,
  (select count(*) from public.friendships f where f.user_id = u.id) as friends,
  (select count(*) from public.cheers c where c.from_id = u.id) as cheers_sent,
  (select count(*) from public.challenges c where c.user_id = u.id and not c.deleted and c.together_id is not null) as together_challenges
from auth.users u
left join public.profiles p on p.id = u.id;
revoke all on public.usage_summary from anon, authenticated;
