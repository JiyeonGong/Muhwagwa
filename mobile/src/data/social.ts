// 친구 기능 서버 통신. 친구 기록은 이 기기에 저장하지 않고 그때그때 서버에서 받는다.
// 서버 함수는 supabase/migrations/20261219000000_friends.sql 참고.

import { type Db, joinTogether, markTogether, startChallenge } from '@/data/db';
import { supabase } from '@/data/supabase';
import { requestSync } from '@/data/syncRunner';
import {
  type CheerKind,
  type FriendGarden,
  type Inbox,
  type Invite,
  normalizeCode,
  parseGardens,
  parseInbox,
  parseMembers,
  type TogetherMember,
} from '@/domain/friends';

const MESSAGES: Record<string, string> = {
  not_signed_in: '로그인이 필요해요.',
  code_not_found: '그 코드를 가진 친구를 찾지 못했어요. 코드를 다시 확인해 주세요.',
  own_code: '내 친구 코드예요. 친구의 코드를 넣어 주세요.',
  too_many_friends: '친구는 50명까지 맺을 수 있어요.',
  not_friend: '친구 사이가 아니에요.',
  already_cheered: '오늘은 이미 응원을 보냈어요. 내일 또 보내 주세요.',
  challenge_not_found: '이 7일 도전을 찾지 못했어요.',
  not_synced: '기록이 아직 서버에 올라가지 않았어요. 인터넷 연결을 확인해 주세요.',
  challenge_over: '이미 끝난 7일 도전이에요.',
  already_joined: '이미 함께하고 있어요.',
};

/** 화면에 그대로 보여 줄 수 있는 한국어 오류 */
export class SocialError extends Error {}

function friendly(error: unknown): SocialError {
  const text = String((error as { message?: string })?.message ?? error);
  const key = Object.keys(MESSAGES).find((k) => text.includes(k));
  return new SocialError(key ? MESSAGES[key] : '인터넷 연결을 확인하고 다시 시도해 주세요.');
}

function client() {
  if (!supabase) throw new SocialError('서버에 연결되어 있지 않아요.');
  return supabase;
}

async function rpc<T = unknown>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw friendly(error);
  return data as T;
}

// 받은 응원·초대 수가 바뀌면 탭 배지를 다시 그린다 ---------------------------------
const inboxListeners = new Set<(n: number) => void>();
export function onInboxCount(cb: (n: number) => void): () => void {
  inboxListeners.add(cb);
  return () => inboxListeners.delete(cb);
}
function emitInbox(inbox: Inbox) {
  const n = inbox.cheers.length + inbox.invites.length;
  inboxListeners.forEach((cb) => cb(n));
}

// 내 프로필 ----------------------------------------------------------------------
export type FriendProfile = { nickname: string | null; friendCode: string };

export async function getMyFriendProfile(): Promise<FriendProfile> {
  const d = await rpc<{ nickname: string | null; friend_code: string }>('my_friend_profile');
  return { nickname: d.nickname, friendCode: d.friend_code };
}

export async function setNickname(nickname: string): Promise<void> {
  const c = client();
  const { data } = await c.auth.getUser();
  if (!data.user) throw new SocialError(MESSAGES.not_signed_in);
  const { error } = await c.from('profiles').update({ nickname: nickname.trim() }).eq('id', data.user.id);
  if (error) throw friendly(error);
}

export const resetFriendCode = () => rpc<string>('reset_friend_code');

// 친구 --------------------------------------------------------------------------
export async function addFriend(code: string): Promise<{ id: string; nickname: string }> {
  return rpc('add_friend', { code: normalizeCode(code) });
}

export const removeFriend = (friendId: string) => rpc<void>('remove_friend', { friend: friendId });

export async function getFriendGardens(): Promise<FriendGarden[]> {
  return parseGardens(await rpc('friend_gardens'));
}

export const sendCheer = (friendId: string, kind: CheerKind) => rpc<void>('send_cheer', { friend: friendId, kind });

// 받은 응원·초대 ------------------------------------------------------------------
export async function getInbox(): Promise<Inbox> {
  const inbox = parseInbox(await rpc('my_inbox'));
  emitInbox(inbox);
  return inbox;
}

/** 탭 배지용. 서버가 없거나 실패하면 조용히 넘어간다. */
export async function refreshInboxCount(): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  await getInbox().catch(() => undefined);
}

export async function markCheersSeen(): Promise<void> {
  await rpc('mark_cheers_seen');
}

// 함께하는 도전 -------------------------------------------------------------------

/** 내 도전에 친구를 초대한다: 도전을 '함께하기'로 표시해 서버에 올린 뒤 초대를 보낸다. */
export async function inviteFriend(db: Db, challengeId: string, friendId: string): Promise<void> {
  await markTogether(db, challengeId);
  await requestSync(db);
  await rpc('invite_friend', { challenge: challengeId, friend: friendId });
}

/**
 * 친구와 함께하는 7일 도전을 새로 만들고 친구들을 초대한다 (내 목표와는 따로).
 * 만든 도전 id를 돌려준다. 초대가 일부 실패해도 도전은 남는다.
 */
export async function createTogether(
  db: Db,
  input: { goalTitle: string; action: string; startDate: string },
  friendIds: string[],
): Promise<string> {
  const id = await startChallenge(db, { goalTitle: input.goalTitle, action: input.action, startDate: input.startDate });
  await markTogether(db, id);
  await requestSync(db);
  for (const f of friendIds) await rpc('invite_friend', { challenge: id, friend: f });
  return id;
}

/** 초대를 받아들인다: 같은 할 일·시작일로 도전을 만들고 올린 뒤 답한다. 만든 도전 id를 돌려준다. */
export async function acceptInvite(db: Db, invite: Invite): Promise<string> {
  const id = await joinTogether(db, invite);
  await requestSync(db);
  await rpc('answer_invite', { invite: invite.id, accept: true });
  return id;
}

export const declineInvite = (invite: Invite) => rpc<void>('answer_invite', { invite: invite.id, accept: false });

export async function getTogetherMembers(): Promise<TogetherMember[]> {
  return parseMembers(await rpc('together_members'));
}

/** 로그인돼 있고 서버가 있을 때만 친구 기능을 쓴다 */
export const socialAvailable = () => !!supabase;
