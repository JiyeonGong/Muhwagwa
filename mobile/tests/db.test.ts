/**
 * @jest-environment node
 */
import { DatabaseSync } from 'node:sqlite';

import {
  type Db,
  ActiveLimitError,
  finishChallenge,
  getActiveChallenges,
  getSetting,
  listGoals,
  migrate,
  setCheck,
  setReminder,
  setSetting,
  startChallenge,
} from '@/data/db';

// expo-sqlite와 같은 모양의 메모리 DB
function memoryDb(): Db {
  const raw = new DatabaseSync(':memory:');
  return {
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, ...params) {
      const r = raw.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getFirstAsync<T>(sql: string, ...params: (string | number | null)[]) {
      return (raw.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, ...params: (string | number | null)[]) {
      return raw.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

async function getActiveChallenge(db: Db) {
  return (await getActiveChallenges(db))[0] ?? null;
}

describe('DB', () => {
  let db: Db;
  beforeEach(async () => {
    db = memoryDb();
    await migrate(db);
  });

  it('마이그레이션은 여러 번 돌려도 안전하다', async () => {
    await migrate(db);
    expect(await getActiveChallenge(db)).toBeNull();
  });

  it('새 목표와 7일 도전을 만들고 체크한다', async () => {
    const id = await startChallenge(db, { goalTitle: ' 영어로 말하기 ', action: '문장 하나 말하기', cue: '', startDate: '2026-12-18' });
    await setCheck(db, id, '2026-12-18', true);
    await setCheck(db, id, '2026-12-18', true); // 두 번 눌러도 한 번
    const c = await getActiveChallenge(db);
    expect(c).toMatchObject({ id, goalTitle: '영어로 말하기', cue: null, checkedDates: ['2026-12-18'] });
    await setCheck(db, id, '2026-12-18', false);
    expect((await getActiveChallenge(db))?.checkedDates).toEqual([]);
  });

  it('도전을 끝내면 무화과가 쌓이고 누적 횟수는 남는다', async () => {
    const first = await startChallenge(db, { goalTitle: '운동', action: '10분 걷기', startDate: '2026-12-01' });
    await setCheck(db, first, '2026-12-01', true);
    await setCheck(db, first, '2026-12-03', true);
    await finishChallenge(db, first, 'same');
    expect(await getActiveChallenge(db)).toBeNull();

    const goalId = (await listGoals(db))[0].id;
    const second = await startChallenge(db, { goalId, action: '15분 걷기', startDate: '2026-12-08' });
    await setCheck(db, second, '2026-12-08', true);

    const [g] = await listGoals(db);
    expect(g).toMatchObject({ title: '운동', fruitCount: 1, totalChecks: 3 });
    expect(g.active?.id).toBe(second);
  });

  it('다른 목표는 동시에 진행하고, 같은 목표는 새 도전으로 이어 간다', async () => {
    const a = await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' });
    const b = await startChallenge(db, { goalTitle: 'B', action: 'b', startDate: '2026-12-02' });
    expect((await getActiveChallenges(db)).map((c) => c.id)).toEqual([a, b]);

    const goalA = (await listGoals(db)).find((g) => g.title === 'A')!;
    const a2 = await startChallenge(db, { goalId: goalA.id, action: 'a2', startDate: '2026-12-08' });
    expect((await getActiveChallenges(db)).map((c) => c.id)).toEqual([b, a2]);
    expect((await listGoals(db)).find((g) => g.title === 'A')).toMatchObject({ fruitCount: 1 });
  });

  it('동시에 3개까지만 진행한다', async () => {
    for (const t of ['A', 'B', 'C']) await startChallenge(db, { goalTitle: t, action: t, startDate: '2026-12-01' });
    await expect(startChallenge(db, { goalTitle: 'D', action: 'd', startDate: '2026-12-01' })).rejects.toBeInstanceOf(
      ActiveLimitError,
    );
    expect((await listGoals(db)).map((g) => g.title)).not.toContain('D'); // 목표도 만들어지지 않는다
    // 진행 중인 목표로 새 도전을 이어 가는 건 된다
    const goalA = (await listGoals(db)).find((g) => g.title === 'A')!;
    await startChallenge(db, { goalId: goalA.id, action: 'a2', startDate: '2026-12-08' });
    expect(await getActiveChallenges(db)).toHaveLength(3);
  });

  it('설정 값을 저장한다', async () => {
    expect(await getSetting(db, 'onboarded')).toBeNull();
    await setSetting(db, 'onboarded', '1');
    await setSetting(db, 'onboarded', '2');
    expect(await getSetting(db, 'onboarded')).toBe('2');
  });

  it('알림 시간을 저장하고 바꾼다', async () => {
    const id = await startChallenge(db, { goalTitle: 'A', action: 'a', reminder: '21:30', startDate: '2026-12-01' });
    expect((await getActiveChallenge(db))?.reminder).toBe('21:30');
    await setReminder(db, id, null);
    expect((await getActiveChallenge(db))?.reminder).toBeNull();
  });

  it('v1 DB를 최신으로 올린다 (알림 칸, 설정 표)', async () => {
    const old = memoryDb();
    await old.execAsync(
      "CREATE TABLE goals (id INTEGER PRIMARY KEY, title TEXT, created_at TEXT); CREATE TABLE challenges (id INTEGER PRIMARY KEY, goal_id INTEGER, action TEXT, cue TEXT, start_date TEXT, finished_at TEXT, next_choice TEXT); CREATE TABLE checkins (challenge_id INTEGER, date TEXT); PRAGMA user_version = 1;",
    );
    await migrate(old);
    await startChallenge(old, { goalTitle: 'A', action: 'a', reminder: '08:00', startDate: '2026-12-01' });
    expect((await getActiveChallenge(old))?.reminder).toBe('08:00');
    await setSetting(old, 'k', 'v');
    expect(await getSetting(old, 'k')).toBe('v');
  });

  it('할 일이 비어 있으면 만들지 않는다', async () => {
    await expect(startChallenge(db, { goalTitle: 'A', action: '  ', startDate: '2026-12-01' })).rejects.toThrow();
    expect(await listGoals(db)).toEqual([]);
  });
});
