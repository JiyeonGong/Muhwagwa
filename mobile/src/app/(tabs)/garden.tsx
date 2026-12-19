import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Fig, RIPE_FIG } from '@/components/Fig';
import { Body, Button, Paper, Title } from '@/components/ui';
import { type GoalSummary, listGoals, MAX_ACTIVE } from '@/data/db';
import { onRemoteChange } from '@/data/syncRunner';
import { useReload } from '@/data/useReload';
import { progressOf, toDateKey } from '@/domain/challenge';
import { color, font } from '@/theme';

const MAX_FRUITS_SHOWN = 14;

export default function GardenScreen() {
  const db = useSQLiteContext();
  const [goals, setGoals] = useState<GoalSummary[] | null>(null);
  const load = useCallback(() => {
    listGoals(db).then(setGoals);
  }, [db]);
  useReload(load);
  useEffect(() => onRemoteChange(load), [load]);

  const today = toDateKey(new Date());
  const activeCount = goals?.filter((g) => g.active).length ?? 0;

  return (
    <Paper scroll>
      <View style={styles.header}>
        <Title style={styles.title}>나의 정원</Title>
        <Button label="계정" variant="text" onPress={() => router.push('/account')} />
      </View>
      <Body muted>목표 하나가 나무 한 그루예요. 7일 도전을 마칠 때마다 무화과를 따요.</Body>

      {goals && goals.length === 0 ? (
        <View style={styles.empty}>
          <Fig stage={0} size={140} />
          <Body muted style={styles.center}>
            아직 심은 나무가 없어요.
          </Body>
          <Button label="첫 7일 도전 시작하기" onPress={() => router.push('/new')} style={styles.emptyButton} />
        </View>
      ) : null}

      {goals?.map((g) => {
        const p = g.active ? progressOf(g.active.startDate, g.active.checkedDates, today) : null;
        const shown = Math.min(g.fruitCount, MAX_FRUITS_SHOWN);
        return (
          <View key={g.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Fig stage={p ? p.stage : 7} size={88} />
              <View style={styles.cardText}>
                <Body style={styles.goalTitle}>{g.title}</Body>
                <Body muted style={styles.small}>
                  {p && g.active
                    ? `${g.active.togetherId ? '친구와 함께 ' : '지금 '}7일 도전 중 · ${p.isOver ? '돌아볼 차례' : `${p.dayNumber}일째`}`
                    : '쉬는 중'}
                </Body>
                <Body muted style={styles.small}>
                  무화과 {g.fruitCount}개 · 지금까지 {g.totalChecks}번
                </Body>
              </View>
            </View>
            {shown > 0 ? (
              <View style={styles.fruits} accessible accessibilityLabel={`딴 무화과 ${g.fruitCount}개`}>
                {Array.from({ length: shown }, (_, i) => (
                  <Image key={i} source={RIPE_FIG} style={styles.fruit} />
                ))}
                {g.fruitCount > shown ? <Body muted style={styles.more}>+{g.fruitCount - shown}</Body> : null}
              </View>
            ) : null}
            {!g.active && activeCount < MAX_ACTIVE ? (
              <Button
                label="이 목표로 다시 시작하기"
                variant="soft"
                onPress={() => router.push({ pathname: '/new', params: { goalId: g.id } })}
              />
            ) : null}
          </View>
        );
      })}
    </Paper>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  title: {},
  center: { textAlign: 'center' },
  empty: { alignItems: 'center', marginTop: 40, gap: 12 },
  emptyButton: { alignSelf: 'stretch' },
  card: {
    marginTop: 16,
    padding: 16,
    borderRadius: 22,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardText: { flex: 1, gap: 2 },
  goalTitle: { fontFamily: font.title, fontSize: 18, lineHeight: 26 },
  small: { fontSize: 13 },
  fruits: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 },
  fruit: { width: 30, height: 30 },
  more: { fontSize: 13, marginLeft: 4 },
});
