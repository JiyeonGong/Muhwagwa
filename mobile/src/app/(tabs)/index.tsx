import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, DayDots, DoneBadge, Paper, Title } from '@/components/ui';
import { type Challenge, devShiftAllOneDay, getActiveChallenges, MAX_ACTIVE, setCheck } from '@/data/db';
import { syncReminders } from '@/data/reminders';
import { onRemoteChange, requestSync } from '@/data/syncRunner';
import { useReload } from '@/data/useReload';
import { type ChallengeProgress, progressOf, stageMessage, toDateKey } from '@/domain/challenge';
import { formatTime } from '@/domain/reminder';
import { color, font } from '@/theme';

type Item = { challenge: Challenge; p: ChallengeProgress };

export default function TodayScreen() {
  const db = useSQLiteContext();
  // 오늘 화면에는 내 목표만. 친구와 함께하는 도전은 친구 탭에서 본다.
  const [items, setItems] = useState<Item[] | null>(null);
  const [togetherCount, setTogetherCount] = useState(0);

  const load = useCallback(() => {
    const today = toDateKey(new Date());
    getActiveChallenges(db).then((list) => {
      const mine = list.filter((c) => !c.togetherId);
      setItems(mine.map((c) => ({ challenge: c, p: progressOf(c.startDate, c.checkedDates, today) })));
      setTogetherCount(list.length - mine.length);
      syncReminders(list);
    });
  }, [db]);
  useReload(
    useCallback(() => {
      load();
      requestSync(db);
    }, [load, db]),
  );
  useEffect(() => onRemoteChange(load), [load]);

  const toggle = async (challengeId: string, date: string, checked: boolean) => {
    if (checked) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
    await setCheck(db, challengeId, date, checked);
    load();
    requestSync(db);
  };

  if (items === null) return <Paper>{null}</Paper>;
  // 동시에 할 수 있는 수는 함께하는 도전까지 합쳐서 센다
  const canAdd = items.length + togetherCount < MAX_ACTIVE;
  const togetherHint =
    togetherCount > 0 ? (
      <Button
        label={`친구와 함께하는 도전 ${togetherCount}개는 친구 탭에 있어요`}
        variant="text"
        onPress={() => router.navigate('/friends')}
      />
    ) : null;
  if (items.length === 0) return <EmptyToday canAdd={canAdd} hint={togetherHint} />;

  const devTools = __DEV__ ? (
    <Button
      label="(개발용) 다음 날로 넘기기"
      variant="text"
      onPress={async () => {
        await devShiftAllOneDay(db);
        load();
        requestSync(db);
      }}
    />
  ) : null;

  if (items.length === 1) {
    return (
      <SingleChallenge
        item={items[0]}
        onToggle={toggle}
        canAdd={canAdd}
        devTools={
          <>
            {togetherHint}
            {devTools}
          </>
        }
      />
    );
  }

  return (
    <Paper scroll>
      <Title style={styles.pageTitle}>오늘</Title>
      <Body muted style={styles.pageSub}>
        {items.filter((i) => i.p.checkedToday).length} / {items.length} 했어요
      </Body>
      {items.map((item) => (
        <ChallengeCard key={item.challenge.id} item={item} onToggle={toggle} />
      ))}
      {canAdd ? (
        <Button label="+ 다른 목표도 키우기" variant="soft" style={styles.add} onPress={() => router.push('/new')} />
      ) : null}
      {togetherHint}
      {devTools}
    </Paper>
  );
}

type ToggleFn = (challengeId: string, date: string, checked: boolean) => void;

function openReview(c: Challenge) {
  router.push({ pathname: '/review/[id]', params: { id: c.id } });
}

function ReminderLink({ c, compact }: { c: Challenge; compact?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="알림 시간을 바꿔요"
      onPress={() => router.push({ pathname: '/reminder', params: { id: c.id } })}
      style={styles.reminder}
      hitSlop={8}
    >
      <Body muted style={styles.reminderText}>
        {c.reminder
          ? compact
            ? `알림 ${formatTime(c.reminder)}`
            : `매일 ${formatTime(c.reminder)}에 알려 드려요 · 바꾸기`
          : '알림 받기'}
      </Body>
    </Pressable>
  );
}

/** 목표가 하나일 때: 무화과를 크게 */
function SingleChallenge({
  item: { challenge: c, p },
  onToggle,
  canAdd,
  devTools,
}: {
  item: Item;
  onToggle: ToggleFn;
  canAdd: boolean;
  devTools: ReactNode;
}) {
  const today = toDateKey(new Date());
  return (
    <Paper
      scroll
      footer={
        p.isOver ? (
          <Button label="7일 돌아보기" onPress={() => openReview(c)} />
        ) : p.checkedToday ? (
          <>
            <DoneBadge label="오늘 했어요" note={p.isLastDay ? '7일을 모두 지나왔어요' : '내일 또 만나요'} />
            {p.isLastDay ? <Button label="7일 돌아보기" onPress={() => openReview(c)} /> : null}
            <Button label="오늘 한 거 취소하기" variant="text" onPress={() => onToggle(c.id, today, false)} />
          </>
        ) : (
          <Button label="오늘 했어요" onPress={() => onToggle(c.id, today, true)} />
        )
      }
    >
      <Body muted style={styles.kicker}>
        {c.goalTitle} · {p.isOver ? '7일이 끝났어요' : `${p.dayNumber}일째`}
      </Body>
      <Title style={styles.action}>{c.action}</Title>
      {c.cue ? <Body muted>{c.cue}</Body> : null}
      {p.isOver ? null : <ReminderLink c={c} />}

      <View style={styles.figWrap}>
        <Fig stage={p.stage} size={260} />
      </View>
      <Body style={styles.message} accessibilityLiveRegion="polite">
        {p.isOver ? '무화과를 딸 시간이에요. 7일을 돌아봐요.' : stageMessage(p.stage, p.checkedToday)}
      </Body>

      <View style={styles.dots}>
        <DayDots days={p.days} onToggle={(date, checked) => onToggle(c.id, date, checked)} />
      </View>
      <Body muted style={styles.count}>
        이번 7일 동안 {p.checkedCount}번 했어요
        {p.isOver || p.isLastDay ? '' : ` · ${7 - p.dayNumber}일 남았어요`}
      </Body>
      <Body muted style={styles.hint}>
        깜빡한 날은 점을 눌러 고칠 수 있어요
      </Body>

      {canAdd ? (
        <Button label="+ 다른 목표도 키우기" variant="text" onPress={() => router.push('/new')} />
      ) : null}
      {devTools}
    </Paper>
  );
}

/** 목표가 여러 개일 때: 목표마다 카드 하나 */
function ChallengeCard({ item: { challenge: c, p }, onToggle }: { item: Item; onToggle: ToggleFn }) {
  const today = toDateKey(new Date());
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Fig stage={p.stage} size={96} />
        <View style={styles.cardText}>
          <Body muted style={styles.cardKicker}>
            {c.goalTitle} · {p.isOver ? '7일이 끝났어요' : `${p.dayNumber}일째`}
          </Body>
          <Body style={styles.cardAction}>{c.action}</Body>
          {c.cue ? <Body muted style={styles.cardCue}>{c.cue}</Body> : null}
          {p.isOver ? null : <ReminderLink c={c} compact />}
        </View>
      </View>
      <DayDots days={p.days} size={24} onToggle={(date, checked) => onToggle(c.id, date, checked)} />
      {p.isOver ? (
        <Button label="7일 돌아보기" onPress={() => openReview(c)} style={styles.cardButton} />
      ) : p.checkedToday ? (
        <View style={styles.cardDone}>
          <View style={styles.fill}>
            <DoneBadge compact label="오늘 했어요" note={p.isLastDay ? '7일째 완료' : undefined} />
          </View>
          {p.isLastDay ? (
            <Button label="돌아보기" onPress={() => openReview(c)} style={styles.cardSide} />
          ) : (
            <Button label="취소" variant="text" onPress={() => onToggle(c.id, today, false)} style={styles.cardSide} />
          )}
        </View>
      ) : (
        <Button label="오늘 했어요" onPress={() => onToggle(c.id, today, true)} style={styles.cardButton} />
      )}
    </View>
  );
}

function EmptyToday({ canAdd, hint }: { canAdd: boolean; hint: ReactNode }) {
  return (
    <Paper
      footer={
        <>
          {canAdd ? <Button label="7일 도전 시작하기" onPress={() => router.push('/new')} /> : null}
          {hint}
        </>
      }
    >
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
  fill: { flex: 1 },
  pageTitle: { marginTop: 8 },
  pageSub: { fontSize: 14, marginBottom: 4 },
  add: { marginTop: 16 },
  kicker: { fontSize: 14, marginTop: 8 },
  action: { marginTop: 4 },
  reminder: { alignSelf: 'flex-start', marginTop: 6, minHeight: 32, justifyContent: 'center' },
  reminderText: { fontSize: 13, textDecorationLine: 'underline' },
  figWrap: { alignItems: 'center', marginTop: 4 },
  message: { textAlign: 'center', fontFamily: font.serif, fontSize: 17, color: color.plumDeep },
  dots: { marginTop: 20 },
  count: { textAlign: 'center', marginTop: 10, fontSize: 14 },
  hint: { textAlign: 'center', marginTop: 2, fontSize: 12 },
  card: {
    marginTop: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardText: { flex: 1 },
  cardKicker: { fontSize: 13 },
  cardAction: { fontFamily: font.title, fontSize: 18, lineHeight: 25 },
  cardCue: { fontSize: 13 },
  cardButton: { minHeight: 48 },
  cardDone: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardSide: { minHeight: 48, paddingHorizontal: 16 },
  emptyFig: { alignItems: 'center', marginTop: -40, marginBottom: -30 },
  center: { textAlign: 'center' },
  emptyBody: { marginTop: 8 },
});
