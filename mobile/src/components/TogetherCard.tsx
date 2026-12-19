// 친구와 함께하는 7일 도전 카드 (친구 탭). 내 체크 + 함께하는 친구들의 7일.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, DayDots, DoneBadge } from '@/components/ui';
import type { Challenge } from '@/data/db';
import { type ChallengeProgress, progressOf } from '@/domain/challenge';
import type { TogetherMember } from '@/domain/friends';
import { color, font } from '@/theme';

type Props = {
  challenge: Challenge;
  p: ChallengeProgress;
  members: TogetherMember[];
  today: string;
  onToggle: (challengeId: string, date: string, checked: boolean) => void;
};

export function TogetherCard({ challenge: c, p, members, today, onToggle }: Props) {
  const openReview = () => router.push({ pathname: '/review/[id]', params: { id: c.id } });
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Fig stage={p.stage} size={72} />
        <View style={styles.text}>
          <Body muted style={styles.small}>
            {c.goalTitle} · {p.isOver ? '7일이 끝났어요' : `${p.dayNumber}일째`}
          </Body>
          <Body style={styles.action}>{c.action}</Body>
        </View>
      </View>

      <View style={styles.rows}>
        <Row name="나" days={p.days} onToggle={(date, checked) => onToggle(c.id, date, checked)} />
        {members.map((m) => {
          const mp = progressOf(c.startDate, m.checkedDates, today);
          return <Row key={m.userId} name={m.nickname} days={mp.days} done={mp.checkedToday} />;
        })}
        {members.length === 0 ? (
          <Body muted style={styles.small}>
            친구가 초대를 받아들이면 여기에 함께 보여요.
          </Body>
        ) : null}
      </View>

      {p.isOver ? (
        <Button label="7일 돌아보기" onPress={openReview} style={styles.button} />
      ) : p.checkedToday ? (
        <View style={styles.doneRow}>
          <View style={styles.flex}>
            <DoneBadge compact label="오늘 했어요" note={p.isLastDay ? '7일째 완료' : undefined} />
          </View>
          {p.isLastDay ? (
            <Button label="돌아보기" onPress={openReview} style={styles.side} />
          ) : (
            <Button label="취소" variant="text" onPress={() => onToggle(c.id, today, false)} style={styles.side} />
          )}
        </View>
      ) : (
        <Button label="오늘 했어요" onPress={() => onToggle(c.id, today, true)} style={styles.button} />
      )}
    </View>
  );
}

function Row({
  name,
  days,
  done,
  onToggle,
}: {
  name: string;
  days: ChallengeProgress['days'];
  done?: boolean;
  onToggle?: (date: string, checked: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>
        {name}
        {done ? ' ✓' : ''}
      </Text>
      <View style={styles.flex}>
        <DayDots days={days} size={20} onToggle={onToggle} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 22,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 12,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1 },
  small: { fontSize: 13 },
  action: { fontFamily: font.title, fontSize: 18, lineHeight: 25 },
  rows: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { width: 76, fontFamily: font.body, fontSize: 13, color: color.ink },
  flex: { flex: 1 },
  button: { minHeight: 48 },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  side: { minHeight: 48, paddingHorizontal: 16 },
});
