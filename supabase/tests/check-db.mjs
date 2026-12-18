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
for (const f of ['20261218000000_init.sql', '20261218000100_apple_tokens.sql'])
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
