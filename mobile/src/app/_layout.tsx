import { GowunBatang_400Regular, GowunBatang_700Bold } from '@expo-google-fonts/gowun-batang';
import { GowunDodum_400Regular } from '@expo-google-fonts/gowun-dodum';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { AuthProvider } from '@/data/auth';
import { DATABASE_NAME, migrate } from '@/data/db';
import { color } from '@/theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    GowunBatang_400Regular,
    GowunBatang_700Bold,
    GowunDodum_400Regular,
  });

  // 글꼴을 못 불러와도 기본 글꼴로 앱은 열린다.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: color.paper }} />;

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="login" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="account" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="reminder" options={{ presentation: 'modal' }} />
        <Stack.Screen name="review/[id]" options={{ gestureEnabled: false }} />
        <Stack.Screen name="friend/[id]" />
        <Stack.Screen name="together" options={{ presentation: 'modal' }} />
        <Stack.Screen name="me" options={{ presentation: 'modal' }} />
      </Stack>
      </AuthProvider>
    </SQLiteProvider>
  );
}
