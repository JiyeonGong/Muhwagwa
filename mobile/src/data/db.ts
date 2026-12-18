// 테이블 3개: goals(장기 방향), challenges(7일 도전), checkins(날짜별 체크).
// 함수는 expo-sqlite의 SQLiteDatabase 중 아래 메서드만 쓴다. 테스트에서는 node:sqlite로 같은 모양을 만든다.

import { addDays, type DateKey, type NextChoice } from '@/domain/challenge';

type Param = string | number | null;

export type Db = {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: Param[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, ...params: Param[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: Param[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export const DATABASE_NAME = 'muhwagwa.db';
const SCHEMA_VERSION = 3;
/** 동시에 진행할 수 있는 7일 도전 수 */
export const MAX_ACTIVE = 3;

const SETTINGS_TABLE = 'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)';

export async function migrate(db: Db): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;
  if (version >= 1) {
    // 기존 DB를 한 단계씩 올린다
    if (version < 2) await db.execAsync('ALTER TABLE challenges ADD COLUMN reminder TEXT');
    if (version < 3) await db.execAsync(SETTINGS_TABLE);
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    return;
  }
  await db.execAsync(SETTINGS_TABLE);
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      cue TEXT,
      start_date TEXT NOT NULL,
      finished_at TEXT,
      next_choice TEXT,
      reminder TEXT
    );
    CREATE TABLE IF NOT EXISTS checkins (
      challenge_id INTEGER NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      PRIMARY KEY (challenge_id, date)
    );
    CREATE INDEX IF NOT EXISTS challenges_goal ON challenges(goal_id);
    PRAGMA user_version = ${SCHEMA_VERSION};
  `);
}

export type Goal = { id: number; title: string; createdAt: string };

export type Challenge = {
  id: number;
  goalId: number;
  goalTitle: string;
  action: string;
  cue: string | null;
  startDate: DateKey;
  finishedAt: string | null;
  /** 매일 알림 시간 'HH:MM', 없으면 null */
  reminder: string | null;
  checkedDates: DateKey[];
};

export type GoalSummary = Goal & {
  /** 끝낸 7일 도전 수 = 딴 무화과 수 */
  fruitCount: number;
  /** 지금까지 한 횟수 */
  totalChecks: number;
  active: Challenge | null;
};

type ChallengeRow = {
  id: number;
  goal_id: number;
  goal_title: string;
  action: string;
  cue: string | null;
  start_date: string;
  finished_at: string | null;
  reminder: string | null;
};

const CHALLENGE_SELECT = `
  SELECT c.id, c.goal_id, g.title AS goal_title, c.action, c.cue, c.start_date, c.finished_at, c.reminder
  FROM challenges c JOIN goals g ON g.id = c.goal_id`;

async function withCheckins(db: Db, row: ChallengeRow): Promise<Challenge> {
  const dates = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM checkins WHERE challenge_id = ? ORDER BY date',
    row.id,
  );
  return {
    id: row.id,
    goalId: row.goal_id,
    goalTitle: row.goal_title,
    action: row.action,
    cue: row.cue,
    startDate: row.start_date,
    finishedAt: row.finished_at,
    reminder: row.reminder,
    checkedDates: dates.map((d) => d.date),
  };
}

/** 진행 중인 도전들 (최대 MAX_ACTIVE개, 먼저 시작한 순) */
export async function getActiveChallenges(db: Db): Promise<Challenge[]> {
  const rows = await db.getAllAsync<ChallengeRow>(
    `${CHALLENGE_SELECT} WHERE c.finished_at IS NULL ORDER BY c.id`,
  );
  return Promise.all(rows.map((row) => withCheckins(db, row)));
}

export async function getChallenge(db: Db, id: number): Promise<Challenge | null> {
  const row = await db.getFirstAsync<ChallengeRow>(`${CHALLENGE_SELECT} WHERE c.id = ?`, id);
  return row ? withCheckins(db, row) : null;
}

export async function listGoals(db: Db): Promise<GoalSummary[]> {
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    created_at: string;
    fruit_count: number;
    total_checks: number;
    last_used: number;
  }>(`
    SELECT g.id, g.title, g.created_at,
      (SELECT COUNT(*) FROM challenges c WHERE c.goal_id = g.id AND c.finished_at IS NOT NULL) AS fruit_count,
      (SELECT COUNT(*) FROM checkins k JOIN challenges c ON c.id = k.challenge_id WHERE c.goal_id = g.id) AS total_checks,
      (SELECT COALESCE(MAX(c.id), 0) FROM challenges c WHERE c.goal_id = g.id) AS last_used
    FROM goals g
    ORDER BY last_used DESC, g.id DESC`);
  const active = await getActiveChallenges(db);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    createdAt: r.created_at,
    fruitCount: r.fruit_count,
    totalChecks: r.total_checks,
    active: active.find((c) => c.goalId === r.id) ?? null,
  }));
}

export type NewChallenge = {
  /** 기존 목표를 쓰면 goalId, 새 목표면 goalTitle */
  goalId?: number;
  goalTitle?: string;
  action: string;
  cue?: string | null;
  reminder?: string | null;
  startDate: DateKey;
};

export class ActiveLimitError extends Error {
  constructor() {
    super(`최대 ${MAX_ACTIVE}개까지 동시에 할 수 있어요`);
  }
}

/**
 * 새 7일 도전을 시작한다.
 * 같은 목표에 진행 중인 도전이 있으면 그것을 끝내고 이어 간다.
 * 다른 목표까지 합쳐 MAX_ACTIVE개가 넘으면 ActiveLimitError.
 */
export async function startChallenge(db: Db, input: NewChallenge, now = new Date()): Promise<number> {
  const action = input.action.trim();
  const cue = input.cue?.trim() || null;
  if (!action) throw new Error('action is required');
  let challengeId = 0;
  await db.withTransactionAsync(async () => {
    let goalId = input.goalId;
    if (goalId == null) {
      const title = input.goalTitle?.trim();
      if (!title) throw new Error('goal is required');
      const res = await db.runAsync(
        'INSERT INTO goals (title, created_at) VALUES (?, ?)',
        title,
        now.toISOString(),
      );
      goalId = res.lastInsertRowId;
    }
    const others = await db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM challenges WHERE finished_at IS NULL AND goal_id != ?',
      goalId,
    );
    if ((others?.n ?? 0) >= MAX_ACTIVE) throw new ActiveLimitError();
    await db.runAsync(
      'UPDATE challenges SET finished_at = ? WHERE finished_at IS NULL AND goal_id = ?',
      now.toISOString(),
      goalId,
    );
    const res = await db.runAsync(
      'INSERT INTO challenges (goal_id, action, cue, start_date, reminder) VALUES (?, ?, ?, ?, ?)',
      goalId,
      action,
      cue,
      input.startDate,
      input.reminder ?? null,
    );
    challengeId = res.lastInsertRowId;
  });
  return challengeId;
}

export async function setCheck(db: Db, challengeId: number, date: DateKey, checked: boolean): Promise<void> {
  if (checked) {
    await db.runAsync('INSERT OR IGNORE INTO checkins (challenge_id, date) VALUES (?, ?)', challengeId, date);
  } else {
    await db.runAsync('DELETE FROM checkins WHERE challenge_id = ? AND date = ?', challengeId, date);
  }
}

export async function setReminder(db: Db, challengeId: number, time: string | null): Promise<void> {
  await db.runAsync('UPDATE challenges SET reminder = ? WHERE id = ?', time, challengeId);
}

/** 7일 도전을 마치고 열매를 딴다. 다음 선택을 함께 남긴다. */
export async function finishChallenge(
  db: Db,
  challengeId: number,
  choice: NextChoice,
  now = new Date(),
): Promise<void> {
  await db.runAsync(
    'UPDATE challenges SET finished_at = COALESCE(finished_at, ?), next_choice = ? WHERE id = ?',
    now.toISOString(),
    choice,
    challengeId,
  );
}

/** 첫 안내를 본 시각 */
export const ONBOARDED_KEY = 'onboarded';

export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

/** 개발용: 진행 중인 도전을 모두 하루 앞당겨 다음 날처럼 보이게 한다. */
export async function devShiftAllOneDay(db: Db): Promise<void> {
  for (const c of await getActiveChallenges(db)) await devShiftOneDay(db, c.id);
}

async function devShiftOneDay(db: Db, challengeId: number): Promise<void> {
  const row = await db.getFirstAsync<{ start_date: string }>(
    'SELECT start_date FROM challenges WHERE id = ?',
    challengeId,
  );
  if (!row) return;
  const dates = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM checkins WHERE challenge_id = ?',
    challengeId,
  );
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE challenges SET start_date = ? WHERE id = ?',
      addDays(row.start_date, -1),
      challengeId,
    );
    await db.runAsync('DELETE FROM checkins WHERE challenge_id = ?', challengeId);
    for (const d of dates) {
      await db.runAsync(
        'INSERT INTO checkins (challenge_id, date) VALUES (?, ?)',
        challengeId,
        addDays(d.date, -1),
      );
    }
  });
}
