// 로그인 상태와 Apple 로그인·로그아웃·계정 삭제.
import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { type Db, wipeLocalData } from '@/data/db';
import { syncReminders } from '@/data/reminders';
import { supabase } from '@/data/supabase';
import { requestSync } from '@/data/syncRunner';

type AuthState = {
  /** 서버 설정이 있는지. 없으면 로그인 없이 이 기기에만 저장한다 (개발용). */
  configured: boolean;
  /** 처음 로그인 상태를 읽었는지 */
  ready: boolean;
  session: Session | null;
};

const AuthContext = createContext<AuthState>({ configured: false, ready: true, session: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    configured: !!supabase,
    ready: !supabase,
    session: null,
  });

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setState({ configured: true, ready: true, session: data.session });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ configured: true, ready: true, session });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

export class SignInCanceled extends Error {}

/** 한글 이름은 성+이름 붙여서, 그 밖에는 이름 성 순서로 */
export function formatName(given?: string | null, family?: string | null): string {
  const g = given?.trim() ?? '';
  const f = family?.trim() ?? '';
  if (/[가-힣]/.test(g + f)) return `${f}${g}`;
  return [g, f].filter(Boolean).join(' ');
}

/**
 * Apple로 로그인한다. 동의 시각을 프로필에 남기고, 이 기기에 있던 기록을 내 계정으로 올린 뒤 서버 기록을 받는다.
 */
export async function signInWithApple(db: Db, consentedAt: Date): Promise<void> {
  if (!supabase) throw new Error('서버 설정이 없어요');
  // 가로채기를 막는 일회용 값: Apple엔 해시를, 서버엔 원래 값을 보낸다
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new SignInCanceled();
    throw e;
  }
  if (!credential.identityToken) throw new Error('Apple 로그인 정보를 받지 못했어요');

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw error;
  const userId = data.user?.id;

  // Apple은 이름을 첫 로그인 때만 준다
  const fullName = formatName(credential.fullName?.givenName, credential.fullName?.familyName);
  if (fullName) await supabase.auth.updateUser({ data: { full_name: fullName } });
  if (userId) {
    await supabase
      .from('profiles')
      .upsert(
        { id: userId, consented_at: consentedAt.toISOString(), ...(fullName ? { full_name: fullName } : {}) },
        { onConflict: 'id' },
      );
  }

  // 계정 삭제 때 Apple 연결을 끊을 수 있도록 서버가 Apple 토큰을 받아 둔다 (실패해도 로그인은 계속)
  if (credential.authorizationCode) {
    supabase.functions
      .invoke('apple-auth-code', { body: { code: credential.authorizationCode } })
      .catch((e) => console.warn('Apple 토큰 저장 실패', e));
  }

  await requestSync(db);
}

/**
 * 개발용: Apple 없이 익명 계정으로 들어간다 (Apple 개발자 프로그램 가입 전 서버·친구 기능 시험용).
 * Supabase 대시보드에서 익명 로그인(Anonymous sign-ins)을 켜야 한다. 출시 전엔 끈다.
 */
export async function signInForDev(db: Db, consentedAt: Date): Promise<void> {
  if (!supabase) throw new Error('서버 설정이 없어요');
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (data.user) {
    await supabase
      .from('profiles')
      .upsert({ id: data.user.id, consented_at: consentedAt.toISOString() }, { onConflict: 'id' });
  }
  await requestSync(db);
}

/** 로그아웃: 남은 기록을 올린 뒤 이 기기의 기록을 지운다. */
export async function signOut(db: Db): Promise<void> {
  if (!supabase) return;
  await requestSync(db);
  await supabase.auth.signOut();
  await wipeLocalData(db);
  await syncReminders([]);
}

/** 계정 삭제: 서버의 계정과 모든 기록, Apple 연결을 지우고 이 기기의 기록도 지운다. */
export async function deleteAccount(db: Db): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.functions.invoke('delete-account', { body: {} });
  if (error) {
    // Edge Function을 아직 올리지 않았으면 DB 함수로 지운다 (Apple 연결 끊기는 빠짐)
    const rpc = await supabase.rpc('delete_my_account');
    if (rpc.error) throw rpc.error;
  }
  await supabase.auth.signOut({ scope: 'local' });
  await wipeLocalData(db);
  await syncReminders([]);
}
