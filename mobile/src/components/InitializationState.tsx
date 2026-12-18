import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';

type InitializationStateProps = {
  error?: string;
  onRetry?: () => void;
};

export function InitializationState({ error, onRetry }: InitializationStateProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {error ? '초기화에 실패했습니다' : '앱을 준비하고 있습니다'}
      </Text>
      <Text style={styles.message}>
        {error ?? '로컬 데이터베이스를 확인하는 중입니다.'}
      </Text>
      {error && onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
          <Text style={styles.buttonText}>다시 시도</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: tokens.color.accent,
    borderRadius: tokens.radius.medium,
    paddingHorizontal: tokens.spacing.medium,
    paddingVertical: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  container: {
    alignItems: 'center',
    backgroundColor: tokens.color.background,
    flex: 1,
    gap: tokens.spacing.medium,
    justifyContent: 'center',
    padding: tokens.spacing.large,
  },
  message: {
    color: tokens.color.muted,
    textAlign: 'center',
  },
  title: {
    color: tokens.color.text,
    fontSize: 22,
    fontWeight: '700',
  },
});
