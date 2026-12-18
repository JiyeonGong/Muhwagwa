import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppProviders } from '@/providers/app-providers';

export default function RootLayout() {
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="goals/new" options={{ title: '목표 만들기' }} />
        <Stack.Screen name="goals/[goalId]/index" options={{ title: '목표 상세' }} />
        <Stack.Screen
          name="occurrences/[occurrenceId]/log"
          options={{ presentation: 'modal', title: '행동 기록' }}
        />
      </Stack>
    </AppProviders>
  );
}
