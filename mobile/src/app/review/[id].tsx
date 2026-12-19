import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Harvest } from '@/components/Harvest';
import { Body, Button, DayDots, Paper, Title } from '@/components/ui';
import { type Challenge, finishChallenge, type GoalSummary, getChallenge, listGoals, startChallenge } from '@/data/db';
import { requestSync } from '@/data/syncRunner';
import { type NextChoice, progressOf, toDateKey } from '@/domain/challenge';
import { color, font } from '@/theme';

const OPTIONS: { id: NextChoice; title: string; desc: string }[] = [
  { id: 'same', title: '그대로 한 번 더', desc: '같은 일을 7일 더' },
  { id: 'lighter', title: '조금 가볍게', desc: '할 일을 더 작게 줄여요' },
  { id: 'harder', title: '한 단계 올리기', desc: '조금 더 해 볼래요' },
  { id: 'rest', title: '잠깐 쉬어가기', desc: '나무는 그대로 기다려요' },
];

export default function ReviewScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [goal, setGoal] = useState<GoalSummary | null>(null);
  const [pick, setPick] = useState<NextChoice>('same');
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    (async () => {
      const c = await getChallenge(db, id);
      setChallenge(c);
      if (c) setGoal((await listGoals(db)).find((g) => g.id === c.goalId) ?? null);
    })();
  }, [db, id]);

  if (!challenge) return <Paper>{null}</Paper>;

  const p = progressOf(challenge.startDate, challenge.checkedDates, toDateKey(new Date()));
  // 지난 7일 전체를 보여 준다 (오늘 표시·미래 흐림 없이)
  const days = p.days.map((d) => ({ ...d, isToday: false, isFuture: false }));
  const fruits = (goal?.fruitCount ?? 0) + (challenge.finishedAt ? 0 : 1);
  const rested = 7 - p.checkedCount;

  const go = async () => {
    setBusy(true);
    await finishChallenge(db, challenge.id, pick);
    requestSync(db);
    if (pick === 'rest') {
      router.dismissTo('/');
    } else if (pick === 'same') {
      await startChallenge(db, {
        goalId: challenge.goalId,
        action: challenge.action,
        cue: challenge.cue,
        reminder: challenge.reminder,
        startDate: toDateKey(new Date()),
      });
      requestSync(db);
      router.dismissTo('/');
    } else {
      router.dismissTo('/');
      router.push({
        pathname: '/new',
        params: {
          goalId: challenge.goalId,
          action: challenge.action,
          cue: challenge.cue ?? '',
          reminder: challenge.reminder ?? '',
          hint: pick,
        },
      });
    }
  };

  return (
    <Paper
      scroll
      footer={
        <>
          <Button label={pick === 'rest' ? '쉬어가기' : '다음 7일 시작하기'} disabled={busy} onPress={go} />
          {challenge.finishedAt ? null : (
            <Button label="나중에 고를게요" variant="text" onPress={() => router.back()} />
          )}
        </>
      }
    >
      <View style={styles.head}>
        <Body muted style={styles.kicker}>
          {challenge.goalTitle} · {challenge.action}
        </Body>
        <Title style={styles.center}>7일 도전을 마쳤어요</Title>
        <Harvest size={200} onRevealed={() => setRevealed(true)} />
        <Text style={[styles.harvest, { opacity: revealed ? 1 : 0 }]}>무화과 한 알이 잘 익었어요</Text>
        <View style={styles.dots}>
          <DayDots days={days} size={30} />
        </View>
        <Body style={styles.center}>
          7일 중 <Text style={styles.bold}>{p.checkedCount}일</Text> 했어요
          {rested > 0 ? ` · 쉬어간 날 ${rested}일` : ' · 하루도 빠짐없이!'}
        </Body>
        <Body muted style={[styles.center, styles.small]}>
          이 나무에서 딴 무화과 {fruits}개 · 지금까지 {goal?.totalChecks ?? p.checkedCount}번
        </Body>
      </View>

      <Title style={styles.h2}>다음 7일은 어떻게 할까요?</Title>
      <View style={styles.grid}>
        {OPTIONS.map((o) => {
          const on = o.id === pick;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setPick(o.id)}
              style={[styles.option, on && styles.optionOn]}
            >
              <Text style={styles.optionTitle}>{o.title}</Text>
              <Text style={styles.optionDesc}>{o.desc}</Text>
            </Pressable>
          );
        })}
      </View>
    </Paper>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 4, marginTop: 8 },
  kicker: { fontSize: 13, textAlign: 'center' },
  center: { textAlign: 'center' },
  harvest: { fontFamily: font.serif, fontSize: 17, color: color.plumDeep },
  dots: { marginVertical: 10 },
  bold: { fontWeight: '700' },
  small: { fontSize: 13 },
  h2: { fontSize: 18, lineHeight: 26, marginTop: 28, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    width: '48.5%',
    minHeight: 72,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.card,
    gap: 4,
  },
  optionOn: { borderColor: color.plumLine, backgroundColor: color.plumSoft },
  optionTitle: { fontFamily: font.body, fontSize: 15, fontWeight: '700', color: color.ink },
  optionDesc: { fontFamily: font.body, fontSize: 12, lineHeight: 17, color: color.muted },
});
