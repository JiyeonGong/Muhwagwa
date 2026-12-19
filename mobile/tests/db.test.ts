/**
 * @jest-environment node
 */
import {
  type Db,
  ActiveLimitError,
  devShiftAllOneDay,
  finishChallenge,
  getActiveChallenges,
  getSetting,
  joinTogether,
  listGoals,
  markTogether,
  migrate,
  setCheck,
  setReminder,
  setSetting,
  startChallenge,
  wipeLocalData,
} from '@/data/db';

import { memoryDb } from './helpers/memoryDb';

// 테스트에서는 Node의 UUID를 쓴다 (jest가 import보다 먼저 실행해 준다)
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));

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
    const a = await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' }, new Date(2026, 11, 1));
    const b = await startChallenge(db, { goalTitle: 'B', action: 'b', startDate: '2026-12-02' }, new Date(2026, 11, 2));
    expect((await getActiveChallenges(db)).map((c) => c.id)).toEqual([a, b]);

    const goalA = (await listGoals(db)).find((g) => g.title === 'A')!;
    const a2 = await startChallenge(db, { goalId: goalA.id, action: 'a2', startDate: '2026-12-08' }, new Date(2026, 11, 8));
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

  it('v3 기기의 기록을 v4(UUID)로 그대로 옮긴다', async () => {
    const old = memoryDb();
    await old.execAsync(`
      CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE goals (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE challenges (id INTEGER PRIMARY KEY AUTOINCREMENT, goal_id INTEGER NOT NULL, action TEXT NOT NULL,
        cue TEXT, start_date TEXT NOT NULL, finished_at TEXT, next_choice TEXT, reminder TEXT);
      CREATE TABLE checkins (challenge_id INTEGER NOT NULL, date TEXT NOT NULL, PRIMARY KEY (challenge_id, date));
      INSERT INTO settings VALUES ('onboarded', 'x');
      INSERT INTO goals VALUES (1, '영어로 말하기', '2026-12-01T00:00:00.000Z');
      INSERT INTO challenges VALUES (1, 1, '문장 하나', NULL, '2026-12-01', '2026-12-08T00:00:00.000Z', 'same', NULL);
      INSERT INTO challenges VALUES (2, 1, '한 페이지 읽기', '아침에 일어나서', '2026-12-18', NULL, NULL, '21:30');
      INSERT INTO checkins VALUES (1, '2026-12-02'), (1, '2026-12-03'), (2, '2026-12-18');
      PRAGMA user_version = 3;
    `);
    await migrate(old);
    const [g] = await listGoals(old);
    expect(g).toMatchObject({ title: '영어로 말하기', fruitCount: 1, totalChecks: 3 });
    expect(g.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(g.active).toMatchObject({
      action: '한 페이지 읽기',
      cue: '아침에 일어나서',
      reminder: '21:30',
      checkedDates: ['2026-12-18'],
    });
    expect(await getSetting(old, 'onboarded')).toBe('x');
    // 옮긴 기록은 모두 "아직 서버에 안 올림"
    const dirty = await old.getFirstAsync<{ n: number }>(
      'SELECT (SELECT COUNT(*) FROM goals WHERE dirty = 1) + (SELECT COUNT(*) FROM challenges WHERE dirty = 1) + (SELECT COUNT(*) FROM checkins WHERE dirty = 1) AS n',
    );
    expect(dirty?.n).toBe(6);
  });

  it('로그아웃하면 기록을 지우고 첫 안내 표시는 남긴다', async () => {
    await setSetting(db, 'onboarded', 'x');
    await setSetting(db, 'sync_cursor_goals', 'y');
    await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' });
    await wipeLocalData(db);
    expect(await listGoals(db)).toEqual([]);
    expect(await getSetting(db, 'onboarded')).toBe('x');
    expect(await getSetting(db, 'sync_cursor_goals')).toBeNull();
  });

  it('할 일이 비어 있으면 만들지 않는다', async () => {
    await expect(startChallenge(db, { goalTitle: 'A', action: '  ', startDate: '2026-12-01' })).rejects.toThrow();
    expect(await listGoals(db)).toEqual([]);
  });

  it('v4 기기에 함께하는 도전 칸을 더한다 (기록은 그대로)', async () => {
    const old = memoryDb();
    await migrate(old);
    const id = await startChallenge(old, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' });
    await old.execAsync('ALTER TABLE challenges DROP COLUMN together_id; PRAGMA user_version = 4;');
    await migrate(old);
    expect((await getActiveChallenge(old))?.id).toBe(id);
    expect(await markTogether(old, id)).toBe(id);
  });

  describe('친구와 함께하는 도전', () => {
    const invite = { goalTitle: '영어', action: '문장 하나', startDate: '2026-12-17', togetherId: 'tid-1' };

    it('도전을 함께하기로 표시하면 묶음 id가 생기고 다시 올린다', async () => {
      const id = await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-01' });
      await db.runAsync('UPDATE challenges SET dirty = 0');
      expect(await markTogether(db, id)).toBe(id);
      expect(await markTogether(db, id)).toBe(id);
      expect((await getActiveChallenge(db))?.togetherId).toBe(id);
      expect((await db.getFirstAsync<{ dirty: number }>('SELECT dirty FROM challenges'))?.dirty).toBe(1);
    });

    it('초대를 받으면 같은 할 일·시작일로 새 목표에 도전을 시작한다', async () => {
      const id = await joinTogether(db, invite);
      expect(await getActiveChallenge(db)).toMatchObject({
        id,
        goalTitle: '영어',
        action: '문장 하나',
        startDate: '2026-12-17',
        togetherId: 'tid-1',
      });
      // 두 번 눌러도 하나만
      expect(await joinTogether(db, invite)).toBe(id);
      expect(await getActiveChallenges(db)).toHaveLength(1);
    });

    it('같은 이름의 쉬는 목표가 있으면 거기에 심고, 진행 중이면 새 목표를 만든다', async () => {
      const first = await startChallenge(db, { goalTitle: '영어', action: 'x', startDate: '2026-12-01' });
      await finishChallenge(db, first, 'rest');
      await joinTogether(db, invite);
      expect(await listGoals(db)).toHaveLength(1);

      await joinTogether(db, { ...invite, togetherId: 'tid-2' });
      expect((await listGoals(db)).map((g) => g.title)).toEqual(['영어', '영어']);
      expect(await getActiveChallenges(db)).toHaveLength(2);
    });

    it('개발용 "다음 날로 넘기기"는 함께하는 도전의 날짜를 건드리지 않는다', async () => {
      const mine = await startChallenge(db, { goalTitle: 'A', action: 'a', startDate: '2026-12-18' });
      await setCheck(db, mine, '2026-12-18', true);
      const together = await joinTogether(db, invite);
      await setCheck(db, together, '2026-12-18', true);
      await devShiftAllOneDay(db);
      const byId = Object.fromEntries((await getActiveChallenges(db)).map((c) => [c.id, c]));
      expect(byId[mine]).toMatchObject({ startDate: '2026-12-17', checkedDates: ['2026-12-17'] });
      expect(byId[together]).toMatchObject({ startDate: '2026-12-17', checkedDates: ['2026-12-18'] });
    });

    it('이미 3개를 하고 있으면 받을 수 없다', async () => {
      for (const t of ['A', 'B', 'C']) await startChallenge(db, { goalTitle: t, action: t, startDate: '2026-12-01' });
      await expect(joinTogether(db, invite)).rejects.toBeInstanceOf(ActiveLimitError);
    });
  });
});
