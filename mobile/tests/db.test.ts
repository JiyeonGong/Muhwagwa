/**
 * @jest-environment node
 */
import { DatabaseSync } from 'node:sqlite';

import {
  type Db,
  finishChallenge,
  getActiveChallenge,
  listGoals,
  migrate,
  setCheck,
  setReminder,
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

  it('새 도전을 시작하면 진행 중이던 도전은 끝난다 (한 번에 하나)', async () => {
    const a = await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' });
    const b = await startChallenge(db, { goalTitle: 'B', action: 'b', startDate: '2026-12-02' });
    expect((await getActiveChallenge(db))?.id).toBe(b);
    const goals = await listGoals(db);
    expect(goals.map((g) => g.title)).toEqual(['B', 'A']);
    expect(goals.find((g) => g.title === 'A')).toMatchObject({ fruitCount: 1, active: null });
    expect(a).not.toBe(b);
  });

  it('알림 시간을 저장하고 바꾼다', async () => {
    const id = await startChallenge(db, { goalTitle: 'A', action: 'a', reminder: '21:30', startDate: '2026-12-01' });
    expect((await getActiveChallenge(db))?.reminder).toBe('21:30');
    await setReminder(db, id, null);
    expect((await getActiveChallenge(db))?.reminder).toBeNull();
  });

  it('v1 DB에 알림 칸을 더한다', async () => {
    const old = memoryDb();
    await old.execAsync(
      "CREATE TABLE goals (id INTEGER PRIMARY KEY, title TEXT, created_at TEXT); CREATE TABLE challenges (id INTEGER PRIMARY KEY, goal_id INTEGER, action TEXT, cue TEXT, start_date TEXT, finished_at TEXT, next_choice TEXT); CREATE TABLE checkins (challenge_id INTEGER, date TEXT); PRAGMA user_version = 1;",
    );
    await migrate(old);
    await startChallenge(old, { goalTitle: 'A', action: 'a', reminder: '08:00', startDate: '2026-12-01' });
    expect((await getActiveChallenge(old))?.reminder).toBe('08:00');
  });

  it('할 일이 비어 있으면 만들지 않는다', async () => {
    await expect(startChallenge(db, { goalTitle: 'A', action: '  ', startDate: '2026-12-01' })).rejects.toThrow();
    expect(await listGoals(db)).toEqual([]);
  });
});
