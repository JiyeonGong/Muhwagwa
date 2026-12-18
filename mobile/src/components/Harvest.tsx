import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';

const SPARKS = [
  { x: -1, y: -0.55 },
  { x: 1, y: -0.6 },
  { x: -1.1, y: 0.15 },
  { x: 1.15, y: 0.1 },
  { x: -0.55, y: -1 },
  { x: 0.6, y: -0.95 },
];

/**
 * 수확 연출: 다 익은 무화과가 살짝 흔들리고 → 반으로 갈라지며 단면이 드러나고 → 반짝임이 퍼진다.
 * 움직임 줄이기 설정이면 바로 단면을 보여 준다.
 */
export function Harvest({ size, onRevealed }: { size: number; onRevealed?: () => void }) {
  const [v] = useState(() => ({
    wiggle: new Animated.Value(0),
    whole: new Animated.Value(1),
    cut: new Animated.Value(0),
    spark: new Animated.Value(0),
  }));

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        v.whole.setValue(0);
        v.cut.setValue(1);
        onRevealed?.();
        return;
      }
      Animated.sequence([
        Animated.delay(350),
        // 톡톡 흔들기
        Animated.sequence(
          [1, -1, 0.7, -0.7, 0].map((to) =>
            Animated.timing(v.wiggle, { toValue: to, duration: 90, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ),
        ),
        Animated.delay(150),
      ]).start(({ finished }) => {
        if (!finished || cancelled) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onRevealed?.();
        Animated.parallel([
          Animated.timing(v.whole, { toValue: 0, duration: 260, useNativeDriver: true }),
          Animated.spring(v.cut, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
          Animated.timing(v.spark, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
      });
    });
    return () => {
      cancelled = true;
    };
    // 처음 한 번만 재생한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rotate = v.wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] });
  const wholeScale = v.whole.interpolate({ inputRange: [0, 1], outputRange: [1.12, 1] });
  const cutScale = v.cut.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] });
  const sparkOpacity = v.spark.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="다 익은 무화과를 반으로 갈랐어요"
      style={{ width: size, height: size }}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: v.whole, transform: [{ rotate }, { scale: wholeScale }] }]}
      >
        <Fig stage={7} size={size} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.cut, transform: [{ scale: cutScale }] }]}>
        <Fig stage={7} cut size={size} />
      </Animated.View>
      {SPARKS.map((s, i) => (
        <Animated.Text
          key={i}
          style={[
            styles.spark,
            {
              left: size / 2 - 8,
              top: size * 0.55 - 10,
              opacity: sparkOpacity,
              transform: [
                { translateX: v.spark.interpolate({ inputRange: [0, 1], outputRange: [0, s.x * size * 0.42] }) },
                { translateY: v.spark.interpolate({ inputRange: [0, 1], outputRange: [0, s.y * size * 0.42] }) },
              ],
            },
          ]}
        >
          ✦
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  spark: { position: 'absolute', fontSize: 16, color: '#D9A441' },
});
