// 서버 DB 규칙 점검 (실제 Supabase 없이 PGlite로): cd supabase && npm install && npm run check

import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
// Supabase 흉내: auth 스키마, 역할, auth.uid()
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, created_at timestamptz default now(), last_sign_in_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);
for (const f of ['20261218000000_init.sql', '20261218000100_apple_tokens.sql', '20261219000000_friends.sql', '20261219000100_friend_code_grant.sql', '20261219000200_search_path.sql'])
  await db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
ok(true, '마이그레이션 실행');

const U1 = '11111111-1111-1111-1111-111111111111', U2 = '22222222-2222-2222-2222-222222222222';
const G = 'aaaaaaaa-0000-0000-0000-000000000001', C = 'cccccccc-0000-0000-0000-000000000001';
await db.exec(`insert into auth.users (id) values ('${U1}'), ('${U2}')`);
const as = async (u, sql, params) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${u}', false);`);
  try { return await db.query(sql, params); } finally { await db.exec('reset role'); }
};
const err = async (p) => { try { await p; return null; } catch (e) { return e.message; } };

await as(U1, `insert into goals (id, title, created_at, updated_at) values ($1, '영어', now(), '2026-12-18T09:00:00Z')`, [G]);
await as(U1, `insert into challenges (id, goal_id, action, start_date, created_at, updated_at) values ($1, $2, '문장', '2026-12-15', now(), '2026-12-18T09:00:00Z')`, [C, G]);
await as(U1, `insert into checkins (id, challenge_id, date, updated_at) values ($1, $2, '2026-12-15', '2026-12-18T09:00:00Z')`, [`${C}:2026-12-15`, C]);
let r = await as(U1, 'select user_id, synced_at from goals');
ok(r.rows[0].user_id === U1 && r.rows[0].synced_at, 'user_id 자동 채움 + synced_at 기록');

r = await as(U2, 'select * from goals');
ok(r.rows.length === 0, '다른 사람의 목표는 안 보인다');
ok(!!(await err(as(U2, `insert into goals (id, user_id, title, created_at, updated_at) values (gen_random_uuid(), '${U1}', 'x', now(), now())`))), '다른 사람 이름으로 넣을 수 없다');
r = await as(U2, `update goals set title = '해킹' where id = $1`, [G]);
ok(r.affectedRows === 0, '다른 사람 것은 고칠 수 없다');

// 늦게 고친 것이 이김 (upsert)
const up = (title, ts) => as(U1, `insert into goals (id, title, created_at, updated_at) values ($1, $2, now(), $3)
  on conflict (id) do update set title = excluded.title, updated_at = excluded.updated_at`, [G, title, ts]);
await up('영어 말하기', '2026-12-18T10:00:00Z');
await up('예전 값', '2026-12-18T08:00:00Z');
r = await as(U1, 'select title from goals where id = $1', [G]);
ok(r.rows[0].title === '영어 말하기', '오래된 고침은 무시된다');

const s1 = (await as(U1, 'select synced_at from goals')).rows[0].synced_at;
await up('영어 회화', '2026-12-18T11:00:00Z');
const s2 = (await as(U1, 'select synced_at from goals')).rows[0].synced_at;
ok(s2 > s1, '고칠 때마다 synced_at 이 늘어난다');

ok(!!(await err(as(U1, `select * from usage_summary`))), '앱(로그인 사용자)은 이용 현황을 볼 수 없다');
ok(!!(await err(as(U1, `select * from apple_tokens`))), '앱은 Apple 토큰 표를 볼 수 없다');
r = await db.query('select goals, challenges_started, checkins from usage_summary where user_id = $1', [U1]);
ok(Number(r.rows[0].goals) === 1 && Number(r.rows[0].checkins) === 1, '개발자는 이용 현황을 본다');

await as(U2, 'select public.delete_my_account()');
r = await db.query('select id from auth.users');
ok(r.rows.length === 1 && r.rows[0].id === U1, '계정 삭제는 본인 계정만 지운다');
await as(U1, 'select public.delete_my_account()');
const left = await db.query('select (select count(*) from goals) + (select count(*) from challenges) + (select count(*) from checkins) as n');
ok(Number(left.rows[0].n) === 0, '계정을 지우면 기록도 모두 지워진다');
ok(!!(await err(db.query(`set role anon; select public.delete_my_account()`))), '로그인 안 한 사람은 삭제 함수를 못 부른다');

// 친구 기능 ------------------------------------------------------------------
await db.exec('reset role');
const A = '33333333-3333-3333-3333-333333333333', B = '44444444-4444-4444-4444-444444444444', X = '55555555-5555-5555-5555-555555555555';
await db.exec(`insert into auth.users (id) values ('${A}'), ('${B}'), ('${X}')`);
const rpc = async (u, fn, args = '') => (await as(u, `select public.${fn}(${args}) as v`)).rows[0].v;

r = await err(as(A, `insert into profiles (id, consented_at) values ($1, now()) on conflict (id) do update set consented_at = excluded.consented_at`, [A]));
ok(r === null, '가입 때 앱이 프로필(동의 시각)을 직접 만들 수 있다');
const pa = await rpc(A, 'my_friend_profile');
ok(/^[A-HJ-NP-Z2-9]{6}$/.test(pa.friend_code) && pa.nickname === null, '처음 부르면 6자리 친구 코드가 생긴다');
await as(A, `update profiles set nickname = '지연' where id = $1`, [A]);
await as(B, `select public.my_friend_profile()`);
await as(B, `update profiles set nickname = '민수' where id = $1`, [B]);
ok(!!(await err(as(A, `update profiles set friend_code = 'AAAAAA' where id = $1`, [A]))), '친구 코드는 직접 바꿀 수 없다');
ok(!!(await err(as(A, `update profiles set nickname = '아주아주아주아주긴별명입니다' where id = $1`, [A]))), '별명은 12자까지');
const code2 = await rpc(A, 'reset_friend_code');
ok(code2 !== pa.friend_code && code2.length === 6, '친구 코드를 새로 받을 수 있다');
ok((await err(as(B, `select public.add_friend('ZZZZZZ')`)))?.includes('code_not_found'), '없는 코드는 친구가 안 된다');
ok((await err(as(A, `select public.add_friend($1)`, [code2])))?.includes('own_code'), '내 코드로는 친구가 안 된다');
const added = (await as(B, `select public.add_friend($1) as v`, [` ${code2.slice(0, 3).toLowerCase()}-${code2.slice(3)} `])).rows[0].v;
ok(added.nickname === '지연', '친구 코드(소문자·띄어쓰기 섞여도)로 친구가 된다');
ok((await rpc(A, 'friend_gardens')).map((f) => f.nickname).join() === '민수', '친구는 양쪽으로 맺어진다');
ok((await rpc(X, 'friend_gardens')).length === 0, '친구가 아니면 목록에 없다');
ok(!!(await err(as(A, 'select * from friendships'))), '친구 표는 앱에서 직접 볼 수 없다');
ok(!!(await err(as(A, `insert into friendships (user_id, friend_id) values ($1, $2)`, [A, X]))), '친구 표에 직접 넣을 수 없다');

// A의 정원
const GA = 'aaaaaaaa-0000-0000-0000-00000000000a', CA = 'cccccccc-0000-0000-0000-00000000000a';
await as(A, `insert into goals (id, title, created_at, updated_at) values ($1, '영어', now(), now())`, [GA]);
await as(A, `insert into challenges (id, goal_id, action, cue, start_date, created_at, updated_at)
  values ($1, $2, '문장 하나 말하기', '퇴근길', public.today_kst() - 1, now(), now())`, [CA, GA]);
for (const [d, del] of [[1, false], [0, true]])
  await as(A, `insert into checkins (id, challenge_id, date, updated_at, deleted)
    values ($1 || ':' || (public.today_kst() - $3::int), $2, public.today_kst() - $3::int, now(), $4)`, [CA, CA, d, del]);
const gB = (await rpc(B, 'friend_gardens'))[0];
const goalA = gB.goals[0];
ok(goalA.title === '영어' && goalA.active.action === '문장 하나 말하기' && goalA.active.checked.length === 1,
  '친구 정원: 목표·할 일·체크한 날(취소한 날 제외)이 보인다');
ok(!JSON.stringify(gB).includes('퇴근길'), '친구 정원에 "할 시간" 메모는 안 보인다');
ok((await as(B, 'select * from goals')).rows.length === 0, '친구라도 목표 표를 직접 읽을 수는 없다');

// 응원
await as(B, `select public.send_cheer($1, 'cheer')`, [A]);
ok((await err(as(B, `select public.send_cheer($1, 'clap')`, [A])))?.includes('already_cheered'), '한 친구에게 하루 한 번만 응원');
ok((await err(as(X, `select public.send_cheer($1, 'cheer')`, [A])))?.includes('not_friend'), '친구가 아니면 응원할 수 없다');
ok(!!(await err(as(A, `select public.send_cheer($1, '바보')`, [B]))), '정해진 응원 문구만 보낼 수 있다');
ok((await rpc(B, 'friend_gardens'))[0].cheered_today === true, '오늘 응원했는지 보인다');
let inbox = await rpc(A, 'my_inbox');
ok(inbox.cheers.length === 1 && inbox.cheers[0].nickname === '민수' && inbox.cheers[0].kind === 'cheer', '받은 응원이 보인다');
await as(A, 'select public.mark_cheers_seen()');
ok((await rpc(A, 'my_inbox')).cheers.length === 0, '본 응원은 다시 안 보인다');

// 함께하는 도전
ok((await err(as(A, `select public.invite_friend($1, $2)`, [CA, B])))?.includes('not_synced'), 'together_id 없이는 초대 못 함');
await as(A, `update challenges set together_id = id, updated_at = now() where id = $1`, [CA]);
ok((await err(as(A, `select public.invite_friend($1, $2)`, [CA, X])))?.includes('not_friend'), '친구가 아니면 초대 못 함');
ok((await err(as(B, `select public.invite_friend($1, $2)`, [CA, A])))?.includes('challenge_not_found'), '남의 도전으로는 초대 못 함');
await as(A, `select public.invite_friend($1, $2)`, [CA, B]);
await as(A, `select public.invite_friend($1, $2)`, [CA, B]);
inbox = await rpc(B, 'my_inbox');
ok(inbox.invites.length === 1 && inbox.invites[0].action === '문장 하나 말하기' && inbox.invites[0].together_id === CA,
  '초대가 한 번만 들어오고 할 일·시작일이 같이 온다');
ok((await rpc(X, 'my_inbox')).invites.length === 0, '남의 초대는 안 보인다');
const GB = 'aaaaaaaa-0000-0000-0000-00000000000b', CB = 'cccccccc-0000-0000-0000-00000000000b';
await as(B, `insert into goals (id, title, created_at, updated_at) values ($1, '영어', now(), now())`, [GB]);
await as(B, `insert into challenges (id, goal_id, action, start_date, together_id, created_at, updated_at)
  values ($1, $2, '문장 하나 말하기', public.today_kst() - 1, $3, now(), now())`, [CB, GB, CA]);
await as(B, `insert into checkins (id, challenge_id, date, updated_at) values ($1 || ':' || public.today_kst(), $2, public.today_kst(), now())`, [CB, CB]);
await as(B, `select public.answer_invite($1, true)`, [inbox.invites[0].id]);
ok((await rpc(B, 'my_inbox')).invites.length === 0, '답한 초대는 사라진다');
ok((await err(as(A, `select public.invite_friend($1, $2)`, [CA, B])))?.includes('already_joined'), '이미 함께하는 친구는 다시 초대 안 함');
let tm = await rpc(A, 'together_members');
ok(tm.length === 1 && tm[0].nickname === '민수' && tm[0].checked.length === 1, '함께하는 친구의 체크가 보인다');
tm = await rpc(B, 'together_members');
ok(tm.length === 1 && tm[0].nickname === '지연', '양쪽 모두 서로가 보인다');
ok((await rpc(X, 'together_members')).length === 0, '남의 함께하는 도전은 안 보인다');

const CO = 'cccccccc-0000-0000-0000-0000000000ff';
await as(A, `insert into challenges (id, goal_id, action, start_date, together_id, created_at, updated_at)
  values ($1, $2, '끝난 도전', public.today_kst() - 7, $1, now(), now())`, [CO, GA]);
ok((await err(as(A, `select public.invite_friend($1, $2)`, [CO, B])))?.includes('challenge_over'), '7일이 지난 도전엔 초대 못 함');

// 친구 끊기
await as(A, `update challenges set deleted = true, updated_at = now() where id = $1`, [CO]);
await as(B, `select public.remove_friend($1)`, [A]);
ok((await rpc(A, 'friend_gardens')).length === 0 && (await rpc(B, 'friend_gardens')).length === 0, '친구를 끊으면 양쪽에서 사라진다');
ok((await rpc(A, 'together_members')).length === 0, '친구를 끊으면 함께하는 도전에서도 안 보인다');
ok((await err(as(B, `select public.send_cheer($1, 'cheer')`, [A])))?.includes('not_friend'), '끊은 뒤엔 응원할 수 없다');

r = await db.query('select friends, cheers_sent, together_challenges from usage_summary where user_id = $1', [B]);
ok(Number(r.rows[0].cheers_sent) === 1 && Number(r.rows[0].together_challenges) === 1, '이용 현황에 응원·함께하는 도전 수');
await as(A, 'select public.delete_my_account()');
r = await db.query(`select (select count(*) from cheers) + (select count(*) from invites) + (select count(*) from friendships) as n`);
ok(Number(r.rows[0].n) === 0, '계정을 지우면 응원·초대·친구 관계도 지워진다');
