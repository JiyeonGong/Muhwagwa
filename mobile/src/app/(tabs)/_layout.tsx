import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { useAuth } from '@/data/auth';
import { getSetting, ONBOARDED_KEY } from '@/data/db';
import { onInboxCount, refreshInboxCount } from '@/data/social';

import { color, font } from '@/theme';

/** 첫 안내 → 가입(서버가 있을 때) → 앱. 로그아웃하면 다시 가입 화면으로. */
export default function TabLayout() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [inbox, setInbox] = useState(0);
  const signedIn = !!auth.session;
  useFocusEffect(
    useCallback(() => {
      getSetting(db, ONBOARDED_KEY).then((v) => setOnboarded(!!v));
    }, [db]),
  );

  // 받은 응원·초대 수를 친구 탭에 표시 (앱으로 돌아올 때마다 다시 확인)
  useEffect(() => {
    if (!signedIn) return;
    const off = onInboxCount(setInbox);
    refreshInboxCount();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshInboxCount());
    return () => {
      off();
      sub.remove();
    };
  }, [signedIn]);

  if (!auth.ready || onboarded === null) return <View style={{ flex: 1, backgroundColor: color.paper }} />;
  if (!onboarded) return <Redirect href="/welcome" />;
  if (auth.configured && !auth.session) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.plumDeep,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: color.paper, borderTopColor: color.line },
        tabBarLabelStyle: { fontFamily: font.body, fontSize: 13 },
        tabBarIconStyle: { display: 'none' },
        sceneStyle: { backgroundColor: color.paper },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '오늘' }} />
      <Tabs.Screen name="garden" options={{ title: '나의 정원' }} />
      <Tabs.Screen
        name="friends"
        options={{
          title: '친구',
          tabBarBadge: signedIn && inbox > 0 ? inbox : undefined,
          tabBarBadgeStyle: { backgroundColor: color.plum, color: color.white, fontSize: 11 },
        }}
      />
    </Tabs>
  );
}
