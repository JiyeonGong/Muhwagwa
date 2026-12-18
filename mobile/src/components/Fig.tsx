import { useEffect, useRef, useState } from 'react';
import { Animated, type ImageSourcePropType, View } from 'react-native';

import { figStage } from '@/domain/challenge';

// design/art 의 정렬된 그림을 600px로 줄인 사본 (모든 그림의 바닥 위치가 같다)
const STAGES: ImageSourcePropType[] = [
  require('../../assets/fig/fig-0.png'),
  require('../../assets/fig/fig-1.png'),
  require('../../assets/fig/fig-2.png'),
  require('../../assets/fig/fig-3.png'),
  require('../../assets/fig/fig-4.png'),
  require('../../assets/fig/fig-5.png'),
  require('../../assets/fig/fig-6.png'),
  require('../../assets/fig/fig-7.png'),
];
const CUT: ImageSourcePropType = require('../../assets/fig/fig-cut.png');

const LABELS = [
  '씨앗에서 싹이 튼 모습',
  '아주 작은 초록 무화과',
  '작은 초록 무화과',
  '연두빛으로 자라는 무화과',
  '분홍빛이 도는 무화과',
  '보랏빛이 물드는 무화과',
  '거의 익은 무화과',
  '다 익은 보랏빛 무화과',
];

type Props = { stage: number; size: number; cut?: boolean };

/** 단계가 바뀌면 살짝 통통 튀며 커진다. */
export function Fig({ stage, size, cut = false }: Props) {
  const s = figStage(stage);
  const [scale] = useState(() => new Animated.Value(1));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.setValue(0.9);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
  }, [s, cut, scale]);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={cut ? '반으로 가른 무화과 단면' : LABELS[s]}
      style={{ width: size, height: size }}
    >
      <Animated.Image
        source={cut ? CUT : STAGES[s]}
        resizeMode="contain"
        style={{ width: size, height: size, transform: [{ scale }] }}
      />
    </View>
  );
}

export const RIPE_FIG = STAGES[7];
