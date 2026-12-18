import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tokens } from '@/theme/tokens';

type AppScreenProps = PropsWithChildren<{
  title: string;
  subtitle: string;
  safeTop?: boolean;
}>;

export function AppScreen({ children, safeTop = false, subtitle, title }: AppScreenProps) {
  if (safeTop) {
    return <SafeTopScreen subtitle={subtitle} title={title}>{children}</SafeTopScreen>;
  }
  return <ScreenContent subtitle={subtitle} title={title}>{children}</ScreenContent>;
}

function SafeTopScreen({ children, subtitle, title }: AppScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScreenContent paddingTop={tokens.spacing.large + insets.top} subtitle={subtitle} title={title}>
      {children}
    </ScreenContent>
  );
}

function ScreenContent({
  children,
  paddingTop,
  subtitle,
  title,
}: AppScreenProps & { paddingTop?: number }) {
  return (
    <ScrollView
      contentContainerStyle={[styles.content, paddingTop !== undefined && { paddingTop }]}
      style={styles.screen}
      testID="app-screen"
    >
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <View style={styles.body}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: tokens.spacing.medium,
  },
  content: {
    gap: tokens.spacing.large,
    padding: tokens.spacing.large,
  },
  screen: {
    backgroundColor: tokens.color.background,
    flex: 1,
  },
  subtitle: {
    color: tokens.color.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  title: {
    color: tokens.color.text,
    fontSize: 30,
    fontWeight: '700',
  },
});
