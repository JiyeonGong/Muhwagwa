// 앱 안 SQLite. 표 3개: goals(장기 방향), challenges(7일 도전), checkins(날짜별 체크) + settings.
// 서버(Supabase)와 같은 모양이고, 모든 행에 동기화용 칸이 있다.
//   id: 앱에서 만든 UUID (checkins는 '도전id:날짜')
//   updated_at: 마지막으로 고친 시각 / deleted: 지운 표시(행은 남김) / dirty: 아직 서버에 안 올림
// 함수는 expo-sqlite의 SQLiteDatabase 중 아래 메서드만 쓴다. 테스트에서는 node:sqlite로 같은 모양을 만든다.

import * as Crypto from 'expo-crypto';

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
const SCHEMA_VERSION = 5;
/** 동시에 진행할 수 있는 7일 도전 수 */
export const MAX_ACTIVE = 3;

export const newId = () => Crypto.randomUUID();
export const checkinId = (challengeId: string, date: DateKey) => `${challengeId}:${date}`;

const TABLES_V4 = `
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0,
    dirty INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    goal_id TEXT NOT NULL,
    action TEXT NOT NULL,
    cue TEXT,
    start_date TEXT NOT NULL,
    finished_at TEXT,
    next_choice TEXT,
    reminder TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0,
    dirty INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS checkins (
    id TEXT PRIMARY KEY,
    challenge_id TEXT NOT NULL,
    date TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0,
    dirty INTEGER NOT NULL DEFAULT 1
  );
  CREATE INDEX IF NOT EXISTS challenges_goal ON challenges(goal_id);
  CREATE INDEX IF NOT EXISTS checkins_challenge ON checkins(challenge_id);
`;

export async function migrate(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;
  if (version === 0) {
    await db.execAsync(TABLES_V4 + V5 + `PRAGMA user_version = ${SCHEMA_VERSION};`);
    return;
  }
  if (version < 4) await migrateToV4(db);
  // v5: 친구와 함께하는 도전 (같은 together_id끼리 서로의 체크를 본다)
  await db.execAsync(V5 + `PRAGMA user_version = ${SCHEMA_VERSION};`);
}

const V5 = 'ALTER TABLE challenges ADD COLUMN together_id TEXT;';

async function migrateToV4(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  // v1~v3 (숫자 id)를 먼저 v3 모양으로 맞춘 뒤 v4(UUID + 동기화 칸)로 옮긴다
  if (version < 2) await db.execAsync('ALTER TABLE challenges ADD COLUMN reminder TEXT');
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      ALTER TABLE goals RENAME TO goals_v3;
      ALTER TABLE challenges RENAME TO challenges_v3;
      ALTER TABLE checkins RENAME TO checkins_v3;
      DROP INDEX IF EXISTS challenges_goal;
    `);
    await db.execAsync(TABLES_V4);
    const now = new Date().toISOString();
    const goalIds = new Map<number, string>();
    for (const g of await db.getAllAsync<{ id: number; title: string; created_at: string }>(
      'SELECT id, title, created_at FROM goals_v3',
    )) {
      const id = newId();
      goalIds.set(g.id, id);
      await db.runAsync(
        'INSERT INTO goals (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
        id,
        g.title,
        g.created_at,
        now,
      );
    }
    const challengeIds = new Map<number, string>();
    for (const c of await db.getAllAsync<{
      id: number;
      goal_id: number;
      action: string;
      cue: string | null;
      start_date: string;
      finished_at: string | null;
      next_choice: string | null;
      reminder: string | null;
    }>('SELECT * FROM challenges_v3 ORDER BY id')) {
      const goalId = goalIds.get(c.goal_id);
      if (!goalId) continue;
      const id = newId();
      challengeIds.set(c.id, id);
      // 예전 순서를 지키도록 시작일 + 원래 번호로 만든 시각
      const createdAt = `${c.start_date}T00:00:00.${String(c.id % 1000).padStart(3, '0')}Z`;
      await db.runAsync(
        `INSERT INTO challenges (id, goal_id, action, cue, start_date, finished_at, next_choice, reminder, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        goalId,
        c.action,
        c.cue,
        c.start_date,
        c.finished_at,
        c.next_choice,
        c.reminder,
        createdAt,
        now,
      );
    }
    for (const k of await db.getAllAsync<{ challenge_id: number; date: string }>('SELECT * FROM checkins_v3')) {
      const cid = challengeIds.get(k.challenge_id);
      if (!cid) continue;
      await db.runAsync(
        'INSERT INTO checkins (id, challenge_id, date, updated_at) VALUES (?, ?, ?, ?)',
        checkinId(cid, k.date),
        cid,
        k.date,
        now,
      );
    }
    await db.execAsync(`
      DROP TABLE checkins_v3;
      DROP TABLE challenges_v3;
      DROP TABLE goals_v3;
      PRAGMA user_version = 4;
    `);
  });
}

export type Goal = { id: string; title: string; createdAt: string };

export type Challenge = {
  id: string;
  goalId: string;
  goalTitle: string;
  action: string;
  cue: string | null;
  startDate: DateKey;
  finishedAt: string | null;
  /** 매일 알림 시간 'HH:MM', 없으면 null */
  reminder: string | null;
  /** 친구와 함께하는 도전이면 그 묶음 id */
  togetherId: string | null;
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
  id: string;
  goal_id: string;
  goal_title: string;
  action: string;
  cue: string | null;
  start_date: string;
  finished_at: string | null;
  reminder: string | null;
  together_id: string | null;
};

const CHALLENGE_SELECT = `
  SELECT c.id, c.goal_id, g.title AS goal_title, c.action, c.cue, c.start_date, c.finished_at, c.reminder,
    c.together_id
  FROM challenges c JOIN goals g ON g.id = c.goal_id AND g.deleted = 0
  WHERE c.deleted = 0`;

async function withCheckins(db: Db, row: ChallengeRow): Promise<Challenge> {
  const dates = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM checkins WHERE challenge_id = ? AND deleted = 0 ORDER BY date',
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
    togetherId: row.together_id,
    checkedDates: dates.map((d) => d.date),
  };
}

/** 진행 중인 도전들 (최대 MAX_ACTIVE개, 먼저 시작한 순) */
export async function getActiveChallenges(db: Db): Promise<Challenge[]> {
  const rows = await db.getAllAsync<ChallengeRow>(
    `${CHALLENGE_SELECT} AND c.finished_at IS NULL ORDER BY c.created_at, c.id`,
  );
  return Promise.all(rows.map((row) => withCheckins(db, row)));
}

export async function getChallenge(db: Db, id: string): Promise<Challenge | null> {
  const row = await db.getFirstAsync<ChallengeRow>(`${CHALLENGE_SELECT} AND c.id = ?`, id);
  return row ? withCheckins(db, row) : null;
}

export async function listGoals(db: Db): Promise<GoalSummary[]> {
  const rows = await db.getAllAsync<{
    id: string;
    title: string;
    created_at: string;
    fruit_count: number;
    total_checks: number;
    last_used: string | null;
  }>(`
    SELECT g.id, g.title, g.created_at,
      (SELECT COUNT(*) FROM challenges c
        WHERE c.goal_id = g.id AND c.deleted = 0 AND c.finished_at IS NOT NULL) AS fruit_count,
      (SELECT COUNT(*) FROM checkins k JOIN challenges c ON c.id = k.challenge_id
        WHERE c.goal_id = g.id AND c.deleted = 0 AND k.deleted = 0) AS total_checks,
      (SELECT MAX(c.created_at) FROM challenges c WHERE c.goal_id = g.id AND c.deleted = 0) AS last_used
    FROM goals g
    WHERE g.deleted = 0
    ORDER BY COALESCE(last_used, g.created_at) DESC, g.created_at DESC`);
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
  goalId?: string;
  goalTitle?: string;
  action: string;
  cue?: string | null;
  reminder?: string | null;
  startDate: DateKey;
  /** 친구와 함께하는 도전에 들어갈 때 */
  togetherId?: string | null;
};

export class ActiveLimitError extends Error {
  constructor() {
    super(`최대 ${MAX_ACTIVE}개까지 동시에 할 수 있어요`);
  }
}

/** 이 목표를 뺀, 진행 중인 도전 수 */
async function countActive(db: Db, exceptGoalId: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM challenges WHERE finished_at IS NULL AND deleted = 0 AND goal_id != ?',
    exceptGoalId,
  );
  return row?.n ?? 0;
}

/**
 * 새 7일 도전을 시작한다.
 * 같은 목표에 진행 중인 도전이 있으면 그것을 끝내고 이어 간다.
 * 다른 목표까지 합쳐 MAX_ACTIVE개가 넘으면 ActiveLimitError.
 */
export async function startChallenge(db: Db, input: NewChallenge, now = new Date()): Promise<string> {
  const action = input.action.trim();
  const cue = input.cue?.trim() || null;
  if (!action) throw new Error('action is required');
  const at = now.toISOString();
  const challengeId = newId();
  await db.withTransactionAsync(async () => {
    let goalId = input.goalId;
    if (goalId == null) {
      const title = input.goalTitle?.trim();
      if (!title) throw new Error('goal is required');
      goalId = newId();
      if ((await countActive(db, goalId)) >= MAX_ACTIVE) throw new ActiveLimitError();
      await db.runAsync(
        'INSERT INTO goals (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
        goalId,
        title,
        at,
        at,
      );
    } else if ((await countActive(db, goalId)) >= MAX_ACTIVE) {
      throw new ActiveLimitError();
    }
    await db.runAsync(
      `UPDATE challenges SET finished_at = ?, updated_at = ?, dirty = 1
       WHERE finished_at IS NULL AND deleted = 0 AND goal_id = ?`,
      at,
      at,
      goalId,
    );
    await db.runAsync(
      `INSERT INTO challenges (id, goal_id, action, cue, start_date, reminder, together_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      challengeId,
      goalId,
      action,
      cue,
      input.startDate,
      input.reminder ?? null,
      input.togetherId ?? null,
      at,
      at,
    );
  });
  return challengeId;
}

export async function setCheck(
  db: Db,
  challengeId: string,
  date: DateKey,
  checked: boolean,
  now = new Date(),
): Promise<void> {
  await db.runAsync(
    `INSERT INTO checkins (id, challenge_id, date, updated_at, deleted, dirty) VALUES (?, ?, ?, ?, ?, 1)
     ON CONFLICT(id) DO UPDATE SET deleted = excluded.deleted, updated_at = excluded.updated_at, dirty = 1`,
    checkinId(challengeId, date),
    challengeId,
    date,
    now.toISOString(),
    checked ? 0 : 1,
  );
}

export async function setReminder(db: Db, challengeId: string, time: string | null, now = new Date()): Promise<void> {
  await db.runAsync(
    'UPDATE challenges SET reminder = ?, updated_at = ?, dirty = 1 WHERE id = ?',
    time,
    now.toISOString(),
    challengeId,
  );
}

/** 7일 도전을 마치고 열매를 딴다. 다음 선택을 함께 남긴다. */
export async function finishChallenge(
  db: Db,
  challengeId: string,
  choice: NextChoice,
  now = new Date(),
): Promise<void> {
  const at = now.toISOString();
  await db.runAsync(
    `UPDATE challenges SET finished_at = COALESCE(finished_at, ?), next_choice = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    at,
    choice,
    at,
    challengeId,
  );
}

// 친구와 함께하는 도전 ---------------------------------------------------------

/** 이 도전을 친구와 함께하는 도전으로 표시한다 (이미 묶음이 있으면 그대로). 묶음 id를 돌려준다. */
export async function markTogether(db: Db, challengeId: string, now = new Date()): Promise<string> {
  await db.runAsync(
    'UPDATE challenges SET together_id = id, updated_at = ?, dirty = 1 WHERE id = ? AND together_id IS NULL',
    now.toISOString(),
    challengeId,
  );
  const row = await db.getFirstAsync<{ together_id: string }>(
    'SELECT together_id FROM challenges WHERE id = ?',
    challengeId,
  );
  if (!row) throw new Error('challenge not found');
  return row.together_id;
}

export type TogetherInvite = { goalTitle: string; action: string; startDate: DateKey; togetherId: string };

/**
 * 친구의 초대를 받아 같은 할 일·같은 시작일로 7일 도전을 시작한다.
 * 이미 들어가 있으면 그 도전을 돌려준다. 같은 이름의 쉬는 목표가 있으면 거기에 심고, 없으면 새 목표를 만든다.
 */
export async function joinTogether(db: Db, invite: TogetherInvite, now = new Date()): Promise<string> {
  const joined = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM challenges WHERE together_id = ? AND deleted = 0',
    invite.togetherId,
  );
  if (joined) return joined.id;
  const idle = await db.getFirstAsync<{ id: string }>(
    `SELECT g.id FROM goals g WHERE g.deleted = 0 AND g.title = ?
       AND NOT EXISTS (SELECT 1 FROM challenges c WHERE c.goal_id = g.id AND c.deleted = 0 AND c.finished_at IS NULL)
     ORDER BY g.created_at LIMIT 1`,
    invite.goalTitle.trim(),
  );
  return startChallenge(
    db,
    {
      ...(idle ? { goalId: idle.id } : { goalTitle: invite.goalTitle }),
      action: invite.action,
      startDate: invite.startDate,
      togetherId: invite.togetherId,
    },
    now,
  );
}

// 설정 (이 기기에만 저장, 서버로 보내지 않음) ---------------------------------

/** 첫 안내를 본 시각 */
export const ONBOARDED_KEY = 'onboarded';

export async function getSetting(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

/** 로그아웃·계정 삭제 때: 이 기기의 기록을 모두 지운다 (첫 안내를 본 표시는 남긴다). */
export async function wipeLocalData(db: Db): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM checkins;
      DELETE FROM challenges;
      DELETE FROM goals;
      DELETE FROM settings WHERE key != '${ONBOARDED_KEY}';
    `);
  });
}

// 개발용 -----------------------------------------------------------------

/**
 * 개발용: 진행 중인 도전을 모두 하루 앞당겨 다음 날처럼 보이게 한다.
 * 친구와 함께하는 도전은 친구와 날짜가 어긋나지 않도록 그대로 둔다.
 */
export async function devShiftAllOneDay(db: Db, now = new Date()): Promise<void> {
  for (const c of (await getActiveChallenges(db)).filter((x) => !x.togetherId)) {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'UPDATE challenges SET start_date = ?, updated_at = ?, dirty = 1 WHERE id = ?',
        addDays(c.startDate, -1),
        now.toISOString(),
        c.id,
      );
      for (const d of c.checkedDates) await setCheck(db, c.id, d, false, now);
      for (const d of c.checkedDates) await setCheck(db, c.id, addDays(d, -1), true, now);
    });
  }
}
