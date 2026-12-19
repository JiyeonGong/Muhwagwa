// 친구 기능의 화면용 모양과 규칙 (서버 응답 → 앱 모양). 서버 통신은 data/social.ts.

import { type DateKey, progressOf } from '@/domain/challenge';

/** 응원은 정해진 문구 중에서만 고른다 (서버도 이 네 가지만 받는다) */
export const CHEERS = [
  { kind: 'cheer', text: '오늘도 화이팅! 🌱' },
  { kind: 'clap', text: '잘하고 있어요 👏' },
  { kind: 'proud', text: '꾸준한 모습 멋져요 ✨' },
  { kind: 'together', text: '나도 같이 할게요 🤝' },
] as const;
export type CheerKind = (typeof CHEERS)[number]['kind'];

export function cheerText(kind: string): string {
  return CHEERS.find((c) => c.kind === kind)?.text ?? '응원해요!';
}

export const NICKNAME_MAX = 12;

export function normalizeCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export type FriendChallenge = {
  id: string;
  action: string;
  startDate: DateKey;
  togetherId: string | null;
  checkedDates: DateKey[];
};
export type FriendGoal = { id: string; title: string; fruits: number; active: FriendChallenge | null };
export type FriendGarden = {
  id: string;
  nickname: string;
  cheeredToday: boolean;
  goals: FriendGoal[];
};
export type ReceivedCheer = { id: string; fromId: string; nickname: string; kind: string; createdAt: string };
export type Invite = {
  id: string;
  fromId: string;
  nickname: string;
  goalTitle: string;
  action: string;
  startDate: DateKey;
  togetherId: string;
};
export type Inbox = { cheers: ReceivedCheer[]; invites: Invite[] };
export type TogetherMember = { togetherId: string; userId: string; nickname: string; checkedDates: DateKey[] };

type Json = Record<string, unknown>;
const str = (v: unknown) => (v == null ? '' : String(v));
const list = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);
const dates = (v: unknown): DateKey[] => (Array.isArray(v) ? v.map(String) : []);

export function parseGardens(data: unknown): FriendGarden[] {
  return list(data).map((f) => ({
    id: str(f.id),
    nickname: str(f.nickname) || '친구',
    cheeredToday: f.cheered_today === true,
    goals: list(f.goals).map((g) => {
      const a = g.active as Json | null;
      return {
        id: str(g.id),
        title: str(g.title),
        fruits: Number(g.fruits ?? 0),
        active: a
          ? {
              id: str(a.id),
              action: str(a.action),
              startDate: str(a.start_date),
              togetherId: a.together_id ? str(a.together_id) : null,
              checkedDates: dates(a.checked),
            }
          : null,
      };
    }),
  }));
}

export function parseInbox(data: unknown): Inbox {
  const d = (data ?? {}) as Json;
  return {
    cheers: list(d.cheers).map((c) => ({
      id: str(c.id),
      fromId: str(c.from_id),
      nickname: str(c.nickname) || '친구',
      kind: str(c.kind),
      createdAt: str(c.created_at),
    })),
    invites: list(d.invites).map((i) => ({
      id: str(i.id),
      fromId: str(i.from_id),
      nickname: str(i.nickname) || '친구',
      goalTitle: str(i.goal_title),
      action: str(i.action),
      startDate: str(i.start_date),
      togetherId: str(i.together_id),
    })),
  };
}

export function parseMembers(data: unknown): TogetherMember[] {
  return list(data).map((m) => ({
    togetherId: str(m.together_id),
    userId: str(m.user_id),
    nickname: str(m.nickname) || '친구',
    checkedDates: dates(m.checked),
  }));
}

/** 친구 목록 한 줄: 가장 많이 자란 무화과, 진행 중인 도전 수, 딴 무화과 수, 오늘 한 개수 */
export function gardenSummary(f: FriendGarden, today: DateKey) {
  const active = f.goals.flatMap((g) => (g.active ? [g.active] : []));
  const progress = active.map((c) => progressOf(c.startDate, c.checkedDates, today));
  return {
    stage: progress.reduce((m, p) => Math.max(m, p.stage), 0),
    activeCount: active.length,
    doneToday: progress.filter((p) => p.checkedToday).length,
    fruits: f.goals.reduce((n, g) => n + g.fruits, 0),
  };
}
