import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, DayDots, DoneBadge, Paper, Title } from '@/components/ui';
import { type Challenge, devShiftOneDay, getActiveChallenge, setCheck } from '@/data/db';
import { syncReminders } from '@/data/reminders';
import { useReload } from '@/data/useReload';
import { progressOf, stageMessage, toDateKey } from '@/domain/challenge';
import { formatTime } from '@/domain/reminder';
import { color, font } from '@/theme';

export default function TodayScreen() {
  const db = useSQLiteContext();
  const [challenge, setChallenge] = useState<Challenge | null | undefined>(undefined);
  const [today, setToday] = useState(() => toDateKey(new Date()));

  const load = useCallback(() => {
    setToday(toDateKey(new Date()));
    getActiveChallenge(db).then((c) => {
      setChallenge(c);
      syncReminders(c);
    });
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
      scroll
      footer={
        p.isOver ? (
          <Button label="7일 돌아보기" onPress={openReview} />
        ) : p.checkedToday ? (
          <>
            <DoneBadge label="오늘 했어요" note={p.isLastDay ? '7일을 모두 지나왔어요' : '내일 또 만나요'} />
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
      {p.isOver ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="알림 시간을 바꿔요"
          onPress={() => router.push('/reminder')}
          style={styles.reminder}
          hitSlop={8}
        >
          <Body muted style={styles.reminderText}>
            {challenge.reminder ? `매일 ${formatTime(challenge.reminder)}에 알려 드려요 · 바꾸기` : '알림 받기'}
          </Body>
        </Pressable>
      )}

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
  reminder: { alignSelf: 'flex-start', marginTop: 6, minHeight: 32, justifyContent: 'center' },
  reminderText: { fontSize: 13, textDecorationLine: 'underline' },
  figWrap: { alignItems: 'center', marginTop: 4 },
  message: { textAlign: 'center', fontFamily: font.serif, fontSize: 17, color: color.plumDeep },
  dots: { marginTop: 20 },
  count: { textAlign: 'center', marginTop: 10, fontSize: 14 },
  emptyFig: { alignItems: 'center', marginTop: -40, marginBottom: -30 },
  center: { textAlign: 'center' },
  emptyBody: { marginTop: 8 },
});
