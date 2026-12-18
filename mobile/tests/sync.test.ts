/**
 * @jest-environment node
 */
import {
  type Db,
  finishChallenge,
  getActiveChallenges,
  listGoals,
  markTogether,
  migrate,
  setCheck,
  startChallenge,
} from '@/data/db';
import { type Remote, type RemoteRow, type SyncTable, syncOnce } from '@/data/sync';

import { memoryDb } from './helpers/memoryDb';

// 테스트에서는 Node의 UUID를 쓴다 (jest가 import보다 먼저 실행해 준다)
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));

/** 서버 흉내: 서버 트리거처럼 "늦게 고친 것이 이김" + 받을 때마다 synced_at 증가 */
function memoryServer() {
  const tables: Record<SyncTable, Map<string, RemoteRow>> = {
    goals: new Map(),
    challenges: new Map(),
    checkins: new Map(),
  };
  let clock = Date.UTC(2026, 11, 18);
  const remote: Remote = {
    async push(table, rows) {
      for (const r of rows) {
        const old = tables[table].get(r.id as string);
        if (old && String(r.updated_at) < String(old.updated_at)) continue;
        clock += 1000;
        // 서버는 시각을 '+00:00' 모양으로 돌려준다
        tables[table].set(r.id as string, { ...r, synced_at: new Date(clock).toISOString().replace('Z', '+00:00') });
      }
    },
    async pull(table, since, limit) {
      return [...tables[table].values()]
        .filter((r) => !since || Date.parse(r.synced_at!) > Date.parse(since))
        .sort((a, b) => Date.parse(a.synced_at!) - Date.parse(b.synced_at!))
        .slice(0, limit);
    },
  };
  return { remote, tables };
}

async function device(): Promise<Db> {
  const db = memoryDb();
  await migrate(db);
  return db;
}

const at = (day: number, hour = 12) => new Date(Date.UTC(2026, 11, day, hour));

describe('동기화', () => {
  it('올린 뒤에는 다시 올리지 않는다', async () => {
    const { remote, tables } = memoryServer();
    const a = await device();
    const id = await startChallenge(a, { goalTitle: '영어', action: '문장', startDate: '2026-12-15' }, at(15));
    await setCheck(a, id, '2026-12-15', true, at(15, 13));

    expect(await syncOnce(a, remote)).toMatchObject({ pushed: 3 });
    expect(tables.goals.size).toBe(1);
    expect(tables.checkins.get(`${id}:2026-12-15`)).toMatchObject({ deleted: false, date: '2026-12-15' });
    expect((await syncOnce(a, remote)).pushed).toBe(0);
  });

  it('다른 기기에서 한 체크와 취소가 전해진다', async () => {
    const { remote } = memoryServer();
    const a = await device();
    const b = await device();
    const id = await startChallenge(a, { goalTitle: '영어', action: '문장', startDate: '2026-12-15' }, at(15));
    await setCheck(a, id, '2026-12-15', true, at(15, 13));
    await syncOnce(a, remote);

    await syncOnce(b, remote);
    const [onB] = await getActiveChallenges(b);
    expect(onB).toMatchObject({ id, goalTitle: '영어', checkedDates: ['2026-12-15'] });

    // B에서 취소하고 다음 날 체크 → A에 전해진다
    await setCheck(b, id, '2026-12-15', false, at(16, 9));
    await setCheck(b, id, '2026-12-16', true, at(16, 9));
    await syncOnce(b, remote);
    await syncOnce(a, remote);
    expect((await getActiveChallenges(a))[0].checkedDates).toEqual(['2026-12-16']);
  });

  it('같은 것을 양쪽에서 고치면 늦게 고친 쪽이 이긴다', async () => {
    const { remote } = memoryServer();
    const a = await device();
    const b = await device();
    const id = await startChallenge(a, { goalTitle: '영어', action: '문장', startDate: '2026-12-15' }, at(15));
    await syncOnce(a, remote);
    await syncOnce(b, remote);

    // 인터넷 없이 각자 고침: A는 9시에 체크, B는 10시에 체크 후 취소
    await setCheck(a, id, '2026-12-16', true, at(16, 9));
    await setCheck(b, id, '2026-12-16', true, at(16, 9));
    await setCheck(b, id, '2026-12-16', false, at(16, 10));

    await syncOnce(b, remote); // 늦은 고침이 먼저 올라감
    await syncOnce(a, remote); // 이른 고침은 서버에서 무시되고, A는 서버 값을 받는다
    await syncOnce(b, remote);
    expect((await getActiveChallenges(a))[0].checkedDates).toEqual([]);
    expect((await getActiveChallenges(b))[0].checkedDates).toEqual([]);
  });

  it('아직 안 올린 이 기기의 더 늦은 고침은 받아 온 값으로 덮지 않는다', async () => {
    const { remote } = memoryServer();
    const a = await device();
    const b = await device();
    const id = await startChallenge(a, { goalTitle: '영어', action: '문장', startDate: '2026-12-15' }, at(15));
    await syncOnce(a, remote);
    await syncOnce(b, remote);
    await finishChallenge(b, id, 'rest', at(16, 8));
    await syncOnce(b, remote);

    await setCheck(a, id, '2026-12-16', true, at(16, 9)); // A가 더 늦게 고침 (체크)
    await syncOnce(a, remote);
    // 도전은 B의 '쉬기'로 끝났고, A의 체크도 살아 있다 (서로 다른 행)
    const [goal] = await listGoals(a);
    expect(goal).toMatchObject({ fruitCount: 1, totalChecks: 1, active: null });
  });

  it('새 기기에서 로그인하면 모든 기록을 받는다', async () => {
    const { remote } = memoryServer();
    const a = await device();
    for (const [i, t] of ['영어', '운동', '독서'].entries()) {
      const id = await startChallenge(a, { goalTitle: t, action: t, startDate: '2026-12-15' }, at(15, 9 + i));
      await setCheck(a, id, '2026-12-15', true, at(15, 20));
    }
    await syncOnce(a, remote);

    const fresh = await device();
    expect(await syncOnce(fresh, remote)).toMatchObject({ pulled: 9 });
    expect((await getActiveChallenges(fresh)).map((c) => c.goalTitle)).toEqual(['영어', '운동', '독서']);
  });

  it('함께하는 도전 표시도 다른 기기로 전해진다', async () => {
    const { remote, tables } = memoryServer();
    const a = await device();
    const b = await device();
    const id = await startChallenge(a, { goalTitle: '영어', action: '문장', startDate: '2026-12-15' }, at(15));
    await syncOnce(a, remote);
    await markTogether(a, id, at(15, 14));
    await syncOnce(a, remote);
    expect(tables.challenges.get(id)).toMatchObject({ together_id: id });
    await syncOnce(b, remote);
    expect((await getActiveChallenges(b))[0].togetherId).toBe(id);
  });
});
