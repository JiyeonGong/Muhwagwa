import { type ReactNode, useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  type PressableProps,
  ScrollView,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { DayState } from '@/domain/challenge';
import { color, font } from '@/theme';

// 종이 결 + 은은한 물감 번짐 배경
const PAPER = require('../../assets/paper.jpg');

/** 종이 배경 */
export function Paper({
  children,
  scroll = false,
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
}) {
  return (
    <View style={styles.paper}>
      <Image source={PAPER} resizeMode="cover" style={styles.paperImage} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.scroll, styles.fill]}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </SafeAreaView>
    </View>
  );
}

export function Title({ style, ...rest }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.title, style]} {...rest} />;
}

export function Body({ style, muted, ...rest }: TextProps & { muted?: boolean }) {
  return <Text style={[styles.body, muted && styles.muted, style]} {...rest} />;
}

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: 'primary' | 'soft' | 'text';
  style?: ViewStyle;
};

export function Button({ label, variant = 'primary', style, disabled, ...rest }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'soft' && styles.soft,
        variant === 'text' && styles.textButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
      {...rest}
    >
      <Text
        style={[
          styles.buttonLabel,
          variant === 'primary' ? styles.primaryLabel : styles.softLabel,
          variant === 'text' && styles.textLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelOn]}>{label}</Text>
    </Pressable>
  );
}

/** 오늘 할 일을 마친 상태. 버튼 자리에 놓여 살짝 커지며 나타난다. */
export function DoneBadge({ label, note, compact }: { label: string; note?: string; compact?: boolean }) {
  const [pop] = useState(() => new Animated.Value(0.85));
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }).start();
  }, [pop]);
  return (
    <Animated.View
      accessible
      accessibilityLabel={note ? `${label}. ${note}` : label}
      style={[styles.done, compact && styles.doneCompact, { transform: [{ scale: pop }] }]}
    >
      <View style={styles.doneCheck}>
        <Text style={styles.doneCheckMark}>✓</Text>
      </View>
      <View>
        <Text style={styles.doneLabel}>{label}</Text>
        {note ? <Text style={styles.doneNote}>{note}</Text> : null}
      </View>
    </Animated.View>
  );
}

function dayLabel(d: DayState): string {
  const [, m, day] = d.date.split('-').map(Number);
  const when = d.isToday ? '오늘' : `${m}월 ${day}일`;
  return `${when}, ${d.checked ? '했어요' : d.isFuture ? '아직 오지 않은 날' : '안 했어요'}`;
}

/**
 * 7일 진행 점. 한 날은 보랏빛 물감, 오늘은 테두리, 아직 오지 않은 날은 흐리게.
 * onToggle을 주면 오늘과 지난날 점을 눌러 고칠 수 있다.
 */
export function DayDots({
  days,
  size = 34,
  onToggle,
}: {
  days: DayState[];
  size?: number;
  onToggle?: (date: string, checked: boolean) => void;
}) {
  const done = days.filter((d) => d.checked).length;
  return (
    <View
      accessible={!onToggle}
      accessibilityLabel={`7일 중 ${done}일 했어요`}
      style={[styles.dots, { gap: Math.round(size * 0.24) }]}
    >
      {days.map((d) => {
        const dot = (
          <View
            style={[
              styles.dot,
              { width: size, height: size, borderRadius: size / 2 },
              d.checked ? styles.dotOn : styles.dotOff,
              d.isFuture && styles.dotFuture,
              d.isToday && styles.dotToday,
            ]}
          >
            {d.checked ? (
              <View
                style={[
                  styles.dotShine,
                  { width: size * 0.42, height: size * 0.42, borderRadius: size * 0.21 },
                ]}
              />
            ) : null}
          </View>
        );
        if (!onToggle || d.isFuture) {
          return <View key={d.date}>{dot}</View>;
        }
        return (
          <Pressable
            key={d.date}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: d.checked }}
            accessibilityLabel={dayLabel(d)}
            accessibilityHint="눌러서 고쳐요"
            hitSlop={Math.max(4, Math.round((44 - size) / 2))}
            onPress={() => onToggle(d.date, !d.checked)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            {dot}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { flex: 1, backgroundColor: color.paper, overflow: 'hidden' },
  paperImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  safe: { flex: 1 },
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
  title: { fontFamily: font.title, fontSize: 26, lineHeight: 36, color: color.ink },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22, color: color.ink },
  muted: { color: color.muted },
  button: {
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: color.plum },
  soft: { backgroundColor: color.plumSoft, borderWidth: 1.5, borderColor: color.plumLine },
  textButton: { minHeight: 44, backgroundColor: 'transparent' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  buttonLabel: { fontFamily: font.body, fontSize: 17 },
  primaryLabel: { color: color.white, fontWeight: '700' },
  softLabel: { color: color.plumDeep, fontWeight: '700' },
  textLabel: { fontSize: 15, fontWeight: '400', color: color.muted, textDecorationLine: 'underline' },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.card,
    justifyContent: 'center',
  },
  chipOn: { borderColor: color.plumLine, backgroundColor: color.plumSoft },
  chipLabel: { fontFamily: font.body, fontSize: 14, color: color.ink },
  chipLabelOn: { color: color.plumDeep, fontWeight: '700' },
  done: {
    minHeight: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: color.plumLine,
    backgroundColor: color.plumSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  doneCompact: { minHeight: 48, borderRadius: 24, gap: 10, paddingHorizontal: 14 },
  doneCheck: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: color.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneCheckMark: { color: color.white, fontSize: 16, fontWeight: '700' },
  doneLabel: { fontFamily: font.body, fontSize: 17, fontWeight: '700', color: color.plumDeep },
  doneNote: { fontFamily: font.body, fontSize: 12, color: color.muted, marginTop: 1 },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  dot: { alignItems: 'flex-start', justifyContent: 'flex-start' },
  dotOn: { backgroundColor: color.dot },
  dotOff: { backgroundColor: color.dotEmpty },
  dotFuture: { opacity: 0.5 },
  dotToday: { borderWidth: 2, borderColor: color.plumLine },
  dotShine: { marginTop: '18%', marginLeft: '18%', backgroundColor: color.dotHighlight, opacity: 0.85 },
});
