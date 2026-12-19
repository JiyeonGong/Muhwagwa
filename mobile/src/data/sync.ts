// 앱 SQLite ↔ 서버 동기화.
// 1) 올리기: dirty = 1 인 행을 서버에 upsert 하고, 그 사이 다시 고치지 않았으면 dirty = 0.
// 2) 받기: 표마다 "지난번에 받은 시각(synced_at)" 이후 바뀐 행을 받아 덮어쓴다.
//    같은 행을 양쪽에서 고쳤으면 updated_at이 늦은 쪽이 이긴다 (서버 트리거도 같은 규칙).
// 서버 통신은 Remote 로 감싸서, 테스트에서는 메모리 서버로 바꿔 끼운다.

import { type Db, getSetting, setSetting } from '@/data/db';

export type SyncTable = 'goals' | 'challenges' | 'checkins';
/** 부모부터 올리고 받는다 */
export const SYNC_TABLES: SyncTable[] = ['goals', 'challenges', 'checkins'];

export const COLUMNS: Record<SyncTable, string[]> = {
  goals: ['id', 'title', 'created_at', 'updated_at', 'deleted'],
  challenges: [
    'id',
    'goal_id',
    'action',
    'cue',
    'start_date',
    'finished_at',
    'next_choice',
    'reminder',
    'together_id',
    'created_at',
    'updated_at',
    'deleted',
  ],
  checkins: ['id', 'challenge_id', 'date', 'updated_at', 'deleted'],
};
const TIMESTAMPS = new Set(['created_at', 'updated_at', 'finished_at']);

export type RemoteRow = Record<string, string | number | boolean | null> & { synced_at?: string };

export type Remote = {
  /** 행들을 id 기준으로 넣거나 고친다 */
  push(table: SyncTable, rows: RemoteRow[]): Promise<void>;
  /** synced_at > since 인 행을 synced_at 순으로 최대 limit개 */
  pull(table: SyncTable, since: string | null, limit: number): Promise<RemoteRow[]>;
};

const PAGE = 500;
/** 서버 시각이 조금 엇갈려도 놓치지 않게 1분 겹쳐서 받는다 (덮어써도 결과는 같다) */
const OVERLAP_MS = 60_000;
export const LAST_SYNCED_KEY = 'last_synced_at';
const cursorKey = (t: SyncTable) => `sync_cursor_${t}`;

/** 서버는 '+00:00', 앱은 'Z' 로 쓰므로 비교 전에 같은 모양으로 맞춘다 */
function iso(v: unknown): string | null {
  if (v == null) return null;
  const t = Date.parse(String(v));
  return Number.isNaN(t) ? String(v) : new Date(t).toISOString();
}

function toRemote(table: SyncTable, row: Record<string, unknown>): RemoteRow {
  const out: RemoteRow = {};
  for (const c of COLUMNS[table]) {
    const v = row[c];
    out[c] = c === 'deleted' ? v === 1 || v === true : ((v ?? null) as RemoteRow[string]);
  }
  return out;
}

function toLocal(table: SyncTable, row: RemoteRow): (string | number | null)[] {
  return COLUMNS[table].map((c) => {
    const v = row[c];
    if (c === 'deleted') return v === true || v === 1 ? 1 : 0;
    if (TIMESTAMPS.has(c)) return iso(v);
    return (v ?? null) as string | number | null;
  });
}

export type SyncResult = { pushed: number; pulled: number };

export async function syncOnce(db: Db, remote: Remote, now = new Date()): Promise<SyncResult> {
  let pushed = 0;
  let pulled = 0;

  // 1) 올리기
  for (const table of SYNC_TABLES) {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT ${COLUMNS[table].join(', ')} FROM ${table} WHERE dirty = 1`,
    );
    for (let i = 0; i < rows.length; i += PAGE) {
      const page = rows.slice(i, i + PAGE);
      await remote.push(table, page.map((r) => toRemote(table, r)));
      for (const r of page) {
        await db.runAsync(
          `UPDATE ${table} SET dirty = 0 WHERE id = ? AND updated_at = ?`,
          r.id as string,
          r.updated_at as string,
        );
      }
      pushed += page.length;
    }
  }

  // 2) 받기
  for (const table of SYNC_TABLES) {
    const cursor = await getSetting(db, cursorKey(table));
    let since = cursor ? new Date(Date.parse(cursor) - OVERLAP_MS).toISOString() : null;
    let newest = cursor;
    for (;;) {
      const rows = await remote.pull(table, since, PAGE);
      for (const r of rows) {
        const local = await db.getFirstAsync<{ updated_at: string; dirty: number }>(
          `SELECT updated_at, dirty FROM ${table} WHERE id = ?`,
          r.id as string,
        );
        const remoteUpdated = iso(r.updated_at) ?? '';
        // 이 기기에서 더 늦게 고친 게 아직 안 올라갔으면 그대로 둔다 (다음에 올린다)
        if (local && local.dirty === 1 && local.updated_at > remoteUpdated) continue;
        const cols = COLUMNS[table];
        await db.runAsync(
          `INSERT OR REPLACE INTO ${table} (${cols.join(', ')}, dirty) VALUES (${cols.map(() => '?').join(', ')}, 0)`,
          ...toLocal(table, r),
        );
        pulled += 1;
      }
      const last = rows.at(-1)?.synced_at;
      if (last) newest = !newest || iso(last)! > newest ? iso(last) : newest;
      if (rows.length < PAGE || !last) break;
      since = last;
    }
    if (newest) await setSetting(db, cursorKey(table), newest);
  }

  await setSetting(db, LAST_SYNCED_KEY, now.toISOString());
  return { pushed, pulled };
}
