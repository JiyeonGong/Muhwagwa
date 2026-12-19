-- 무화과 서버 DB (Supabase / Postgres)
-- 앱 안 SQLite와 같은 3개 표 + 프로필. 모든 행은 본인만 읽고 쓸 수 있다 (RLS).
-- 동기화 규칙:
--   · id는 앱에서 만든 UUID (checkins는 "도전id:날짜").
--   · updated_at은 앱이 고친 시각. 더 오래된 고침이 들어오면 무시한다 (마지막 고침이 이김).
--   · synced_at은 서버가 받은 시각. 앱은 "지난번 이후 바뀐 것"을 이 값으로 가져간다.
--   · 지울 때는 행을 지우지 않고 deleted = true 로 표시한다 (다른 기기에도 전해지도록).

-- 프로필 ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  consented_at timestamptz,        -- 개인정보 수집·이용 동의 시각
  created_at timestamptz not null default now()
);

-- 장기 목표 ------------------------------------------------------------
create table public.goals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) <= 100),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

-- 7일 도전 -------------------------------------------------------------
create table public.challenges (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  action text not null check (char_length(action) <= 200),
  cue text check (char_length(cue) <= 100),
  start_date date not null,
  finished_at timestamptz,
  next_choice text check (next_choice in ('same', 'lighter', 'harder', 'rest')),
  reminder text check (reminder ~ '^[0-2][0-9]:[0-5][0-9]$'),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

-- 날짜별 체크 ----------------------------------------------------------
create table public.checkins (
  id text primary key,              -- '<challenge_id>:<YYYY-MM-DD>'
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  date date not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,   -- 체크를 취소하면 true
  synced_at timestamptz not null default now()
);

create index goals_sync on public.goals (user_id, synced_at);
create index challenges_sync on public.challenges (user_id, synced_at);
create index checkins_sync on public.checkins (user_id, synced_at);

-- 동기화 트리거: 받은 시각 기록 + 오래된 고침 무시 -------------------------
create function public.touch_synced_at() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return old;                   -- 더 늦게 고친 서버 값을 지킨다
    end if;
    new.user_id := old.user_id;     -- 주인은 바꿀 수 없다
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

create trigger goals_touch before insert or update on public.goals
  for each row execute function public.touch_synced_at();
create trigger challenges_touch before insert or update on public.challenges
  for each row execute function public.touch_synced_at();
create trigger checkins_touch before insert or update on public.checkins
  for each row execute function public.touch_synced_at();

-- 접근 권한: 본인 것만 ----------------------------------------------------
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.challenges enable row level security;
alter table public.checkins enable row level security;

create policy "본인 프로필" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "본인 목표" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "본인 도전" on public.challenges for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "본인 체크" on public.checkins for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 계정 삭제: 본인 계정과 모든 기록을 지운다 (표들은 on delete cascade) -------
-- Apple 토큰 해지는 Edge Function(delete-account)이 먼저 하고 이 함수를 부른다.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 테스트 사용 현황 (개발자만 대시보드 SQL 편집기에서 본다) -----------------
create view public.usage_summary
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
  (select max(k.date) from public.checkins k where k.user_id = u.id and not k.deleted) as last_checkin_date
from auth.users u
left join public.profiles p on p.id = u.id;
-- 앱(로그인 사용자·익명)에서는 볼 수 없게 막는다
revoke all on public.usage_summary from anon, authenticated;
