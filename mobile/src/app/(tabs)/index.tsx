import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, DayDots, Paper, Title } from '@/components/ui';
import { type Challenge, devShiftOneDay, getActiveChallenge, setCheck } from '@/data/db';
import { useReload } from '@/data/useReload';
import { progressOf, stageMessage, toDateKey } from '@/domain/challenge';
import { color, font } from '@/theme';

export default function TodayScreen() {
  const db = useSQLiteContext();
  const [challenge, setChallenge] = useState<Challenge | null | undefined>(undefined);
  const [today, setToday] = useState(() => toDateKey(new Date()));

  const load = useCallback(() => {
    setToday(toDateKey(new Date()));
    getActiveChallenge(db).then(setChallenge);
  }, [db]);
  useReload(load);

  if (challenge === undefined) return <Paper>{null}</Paper>;
  if (challenge === null) return <EmptyToday />;

  const p = progressOf(challenge.startDate, challenge.checkedDates, today);

  const toggleToday = async (checked: boolean) => {
    if (checked) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
    await setCheck(db, challenge.id, today, checked);
    load();
  };

  const openReview = () => router.push({ pathname: '/review/[id]', params: { id: String(challenge.id) } });

  return (
    <Paper
      footer={
        p.isOver ? (
          <Button label="7일 돌아보기" onPress={openReview} />
        ) : p.checkedToday ? (
          <>
            {p.isLastDay ? <Button label="7일 돌아보기" onPress={openReview} /> : null}
            <Button label="오늘 한 거 취소하기" variant="text" onPress={() => toggleToday(false)} />
          </>
        ) : (
          <Button label="오늘 했어요" onPress={() => toggleToday(true)} />
        )
      }
    >
      <Body muted style={styles.kicker}>
        {challenge.goalTitle} · {p.isOver ? '7일이 끝났어요' : `${p.dayNumber}일째`}
      </Body>
      <Title style={styles.action}>{challenge.action}</Title>
      {challenge.cue ? <Body muted>{challenge.cue}</Body> : null}

      <View style={styles.figWrap}>
        <Fig stage={p.stage} size={260} />
      </View>
      <Body style={styles.message} accessibilityLiveRegion="polite">
        {p.isOver ? '무화과를 딸 시간이에요. 7일을 돌아봐요.' : stageMessage(p.stage, p.checkedToday)}
      </Body>

      <View style={styles.dots}>
        <DayDots days={p.days} />
      </View>
      <Body muted style={styles.count}>
        이번 7일 동안 {p.checkedCount}번 했어요
        {p.isOver || p.isLastDay ? '' : ` · ${7 - p.dayNumber}일 남았어요`}
      </Body>

      {__DEV__ ? (
        <Button
          label="(개발용) 다음 날로 넘기기"
          variant="text"
          onPress={async () => {
            await devShiftOneDay(db, challenge.id);
            load();
          }}
        />
      ) : null}
    </Paper>
  );
}

function EmptyToday() {
  return (
    <Paper footer={<Button label="7일 도전 시작하기" onPress={() => router.push('/new')} />}>
      <View style={styles.emptyFig}>
        <Fig stage={0} size={360} />
      </View>
      <Title style={styles.center}>무엇을 키워 볼까요?</Title>
      <Body muted style={[styles.center, styles.emptyBody]}>
        큰 목표 하나를 정하고, 7일 동안 할 작은 일을 골라요.{'\n'}할 때마다 무화과가 자라요.
      </Body>
    </Paper>
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: 14, marginTop: 8 },
  action: { marginTop: 4 },
  figWrap: { alignItems: 'center', marginTop: 4 },
  message: { textAlign: 'center', fontFamily: font.serif, fontSize: 17, color: color.plumDeep },
  dots: { marginTop: 20 },
  count: { textAlign: 'center', marginTop: 10, fontSize: 14 },
  emptyFig: { alignItems: 'center', marginTop: -40, marginBottom: -30 },
  center: { textAlign: 'center' },
  emptyBody: { marginTop: 8 },
});
