import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/data/auth';
import { getSetting, ONBOARDED_KEY } from '@/data/db';

import { color, font } from '@/theme';

/** 첫 안내 → 가입(서버가 있을 때) → 앱. 로그아웃하면 다시 가입 화면으로. */
export default function TabLayout() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, ONBOARDED_KEY).then((v) => setOnboarded(!!v));
    }, [db]),
  );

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
    </Tabs>
  );
}
