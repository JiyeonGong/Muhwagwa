// Supabase 연결. 주소·공개 키는 mobile/.env 에 넣는다 (.env.example 참고).
// 값이 없으면 서버 없이(이 기기에만 저장) 동작한다 — 개발용.
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { Remote } from '@/data/sync';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: localStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

if (supabase) {
  // 앱이 화면에 있을 때만 로그인 토큰을 자동으로 새로 받는다
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function supabaseRemote(client: SupabaseClient): Remote {
  return {
    async push(table, rows) {
      const { error } = await client.from(table).upsert(rows, { onConflict: 'id' });
      if (error) throw error;
    },
    async pull(table, since, limit) {
      let q = client.from(table).select('*').order('synced_at').limit(limit);
      if (since) q = q.gt('synced_at', since);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  };
}
