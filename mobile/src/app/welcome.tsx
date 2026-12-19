import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, DayDots, Paper, Title } from '@/components/ui';
import { useAuth } from '@/data/auth';
import { listGoals, ONBOARDED_KEY, setSetting } from '@/data/db';
import { color } from '@/theme';

const SAMPLE_DAYS = ['12-14', '12-15', '12-16', '12-17', '12-18', '12-19', '12-20'].map((d, i) => ({
  date: `2026-${d}`,
  checked: [0, 1, 3].includes(i),
  isToday: i === 3,
  isFuture: i > 3,
}));

const SLIDES = [
  {
    fig: { stage: 0 },
    title: '큰 목표를 7일씩 나눠 키워요',
    body: '영어, 운동, 책 읽기… 큰 목표는 방향만 정하고, 7일 동안 매일 할 작은 일 하나를 골라요.',
  },
  {
    fig: { stage: 4 },
    title: '하루 한 번, 한 번만 누르면 돼요',
    body: '할 때마다 무화과가 자라요. 하루 놓쳐도 시들지 않으니 걱정하지 마세요.',
    dots: true,
  },
  {
    fig: { stage: 7, cut: true },
    title: '7일이 지나면 무화과를 따요',
    body: '7일을 돌아보고 다음 7일을 정해요. 목표는 3개까지 함께 키울 수 있어요.',
  },
];

/** 처음 열었을 때 한 번만 보여 주는 안내 */
export default function WelcomeScreen() {
  const db = useSQLiteContext();
  const { configured, session } = useAuth();
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;

  const finish = async () => {
    await setSetting(db, ONBOARDED_KEY, new Date().toISOString());
    // 서버가 있으면 가입부터. 이미 기록이 있으면 홈으로, 없으면 첫 도전 만들기
    if (configured && !session) router.replace('/login');
    else router.replace((await listGoals(db)).length > 0 ? '/' : '/new');
  };

  return (
    <Paper
      footer={
        <>
          <Button label={last ? '첫 도전 시작하기' : '다음'} onPress={last ? finish : () => setI(i + 1)} />
          <Button
            label={last ? '' : '건너뛰기'}
            variant="text"
            disabled={last}
            style={last ? styles.hidden : undefined}
            onPress={finish}
          />
        </>
      }
    >
      <View style={styles.body} accessibilityLiveRegion="polite">
        <Fig stage={s.fig.stage} cut={s.fig.cut} size={280} />
        {s.dots ? (
          <View style={styles.dots}>
            <DayDots days={SAMPLE_DAYS} size={26} />
          </View>
        ) : null}
        <Title style={styles.center}>{s.title}</Title>
        <Body muted style={[styles.center, styles.text]}>
          {s.body}
        </Body>
      </View>
      <View style={styles.pager} accessibilityLabel={`${SLIDES.length}장 중 ${i + 1}번째`} accessible>
        {SLIDES.map((_, k) => (
          <View key={k} style={[styles.page, k === i && styles.pageOn]} />
        ))}
      </View>
    </Paper>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', marginTop: 24, gap: 8 },
  dots: { marginBottom: 8 },
  center: { textAlign: 'center' },
  text: { marginTop: 4, paddingHorizontal: 8 },
  pager: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 24 },
  page: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.dotEmpty },
  pageOn: { width: 22, backgroundColor: color.plum },
  hidden: { opacity: 0 },
});
