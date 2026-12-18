import type { PropsWithChildren } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';

import { tokens } from '@/theme/tokens';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={tokens.color.muted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function ActionButton({
  disabled,
  label,
  onPress,
  secondary = false,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        (pressed || disabled) && styles.buttonMuted,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function ChoiceButton({
  label,
  onPress,
  selected,
}: {
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export const formStyles = StyleSheet.create({
  error: { color: tokens.color.danger, lineHeight: 22 },
  heading: { color: tokens.color.text, fontSize: 18, fontWeight: '700' },
  helper: { color: tokens.color.muted, lineHeight: 21 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.small },
  text: { color: tokens.color.text, fontSize: 16, lineHeight: 23 },
});

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: tokens.color.accent,
    borderRadius: tokens.radius.medium,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: tokens.spacing.medium,
  },
  buttonMuted: { opacity: 0.55 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: tokens.color.surface,
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.medium,
    borderWidth: 1,
    gap: tokens.spacing.small,
    padding: tokens.spacing.medium,
  },
  choice: {
    borderColor: tokens.color.border,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  choiceSelected: { backgroundColor: tokens.color.accent, borderColor: tokens.color.accent },
  choiceText: { color: tokens.color.text, fontWeight: '600' },
  choiceTextSelected: { color: '#FFFFFF' },
  field: { gap: 6 },
  input: {
    backgroundColor: tokens.color.surface,
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.medium,
    borderWidth: 1,
    color: tokens.color.text,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  label: { color: tokens.color.text, fontSize: 14, fontWeight: '600' },
  secondaryButton: { backgroundColor: tokens.color.surface, borderColor: tokens.color.border, borderWidth: 1 },
  secondaryButtonText: { color: tokens.color.accent },
});
