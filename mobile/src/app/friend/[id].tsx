import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, View } from 'react-native';

import { Fig, RIPE_FIG } from '@/components/Fig';
import { Body, Button, DayDots, DoneBadge, Paper, Title } from '@/components/ui';
import { getFriendGardens, removeFriend, sendCheer, SocialError } from '@/data/social';
import { useReload } from '@/data/useReload';
import { progressOf, toDateKey } from '@/domain/challenge';
import { CHEERS, type CheerKind, type FriendGarden } from '@/domain/friends';
import { color, font } from '@/theme';

const MAX_FRUITS_SHOWN = 14;
const message = (e: unknown) => (e instanceof SocialError ? e.message : '잠시 뒤 다시 시도해 주세요.');

/** 친구 정원 구경 + 응원 보내기 */
export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [friend, setFriend] = useState<FriendGarden | null | undefined>(undefined);
  const [sending, setSending] = useState(false);

  const load = useCallback(() => {
    getFriendGardens()
      .then((list) => setFriend(list.find((f) => f.id === id) ?? null))
      .catch(() => setFriend((f) => f ?? null));
  }, [id]);
  useReload(load);

  if (friend === undefined) {
    return (
      <Paper>
        <ActivityIndicator color={color.plum} style={styles.loading} />
      </Paper>
    );
  }
  if (friend === null) {
    return (
      <Paper footer={<Button label="돌아가기" variant="soft" onPress={() => router.back()} />}>
        <Body muted style={styles.loadingText}>
          친구 정원을 불러오지 못했어요.
        </Body>
      </Paper>
    );
  }

  const today = toDateKey(new Date());

  const cheer = async (kind: CheerKind) => {
    setSending(true);
    try {
      await sendCheer(friend.id, kind);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFriend({ ...friend, cheeredToday: true });
    } catch (e) {
      Alert.alert('응원을 보내지 못했어요', message(e));
    } finally {
      setSending(false);
    }
  };

  const unfriend = () =>
    Alert.alert(`${friend.nickname}님과 친구를 끊을까요?`, '서로의 정원이 더 이상 보이지 않아요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '끊기',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeFriend(friend.id);
            router.back();
          } catch (e) {
            Alert.alert('잠시 뒤 다시 시도해 주세요', message(e));
          }
        },
      },
    ]);

  return (
    <Paper scroll>
      <Button label="‹ 친구" variant="text" onPress={() => router.back()} style={styles.back} />
      <Title>{friend.nickname}님의 정원</Title>

      <View style={styles.cheerBox}>
        {friend.cheeredToday ? (
          <DoneBadge label="오늘 응원을 보냈어요" note="내일 또 보낼 수 있어요" />
        ) : (
          <>
            <Text style={styles.sectionTitle}>응원 보내기</Text>
            <View style={styles.cheers}>
              {CHEERS.map((c) => (
                <Button
                  key={c.kind}
                  label={c.text}
                  variant="soft"
                  disabled={sending}
                  onPress={() => cheer(c.kind)}
                  style={styles.cheerButton}
                />
              ))}
            </View>
          </>
        )}
      </View>

      {friend.goals.length === 0 ? (
        <Body muted style={styles.loadingText}>
          아직 심은 나무가 없어요.
        </Body>
      ) : null}
      {friend.goals.map((g) => {
        const p = g.active ? progressOf(g.active.startDate, g.active.checkedDates, today) : null;
        const shown = Math.min(g.fruits, MAX_FRUITS_SHOWN);
        return (
          <View key={g.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Fig stage={p ? p.stage : 7} size={88} />
              <View style={styles.cardText}>
                <Body muted style={styles.small}>
                  {g.title}
                </Body>
                {g.active && p ? (
                  <>
                    <Body style={styles.action}>{g.active.action}</Body>
                    <Body muted style={styles.small}>
                      {p.isOver ? '7일이 끝났어요' : `${p.dayNumber}일째`} ·{' '}
                      {p.checkedToday ? '오늘 했어요 ✓' : '오늘은 아직'}
                      {g.active.togetherId ? ' · 함께하는 도전' : ''}
                    </Body>
                  </>
                ) : (
                  <Body muted style={styles.small}>
                    쉬는 중
                  </Body>
                )}
              </View>
            </View>
            {p ? <DayDots days={p.days} size={24} /> : null}
            {shown > 0 ? (
              <View style={styles.fruits} accessible accessibilityLabel={`딴 무화과 ${g.fruits}개`}>
                {Array.from({ length: shown }, (_, i) => (
                  <Image key={i} source={RIPE_FIG} style={styles.fruit} />
                ))}
                {g.fruits > shown ? <Body muted style={styles.small}>+{g.fruits - shown}</Body> : null}
              </View>
            ) : null}
          </View>
        );
      })}

      <Button label="친구 끊기" variant="text" onPress={unfriend} style={styles.unfriend} />
    </Paper>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 80 },
  loadingText: { textAlign: 'center', marginTop: 40 },
  back: { alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 36 },
  sectionTitle: { fontFamily: font.title, fontSize: 18, color: color.ink },
  cheerBox: { marginTop: 16, gap: 10 },
  cheers: { gap: 8 },
  cheerButton: { minHeight: 48 },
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
  action: { fontFamily: font.title, fontSize: 18, lineHeight: 25 },
  small: { fontSize: 13 },
  fruits: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 },
  fruit: { width: 30, height: 30 },
  unfriend: { marginTop: 24 },
});
