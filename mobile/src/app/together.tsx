import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, Paper, Title } from '@/components/ui';
import { type Challenge, getChallenge } from '@/data/db';
import { getFriendGardens, getTogetherMembers, inviteFriend, SocialError } from '@/data/social';
import { type FriendGarden, gardenSummary } from '@/domain/friends';
import { toDateKey } from '@/domain/challenge';
import { color, font } from '@/theme';

/** 지금 하는 7일 도전에 친구를 초대한다. 친구가 받아들이면 같은 할 일을 같은 날부터 함께한다. */
export default function TogetherScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [friends, setFriends] = useState<FriendGarden[] | null>(null);
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const [invited, setInvited] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const c = await getChallenge(db, id);
      setChallenge(c);
      try {
        const [f, members] = await Promise.all([getFriendGardens(), getTogetherMembers()]);
        const tid = c?.togetherId;
        setJoined(new Set(members.filter((m) => tid && m.togetherId === tid).map((m) => m.userId)));
        setFriends(f);
      } catch {
        setError('친구 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
      }
    })();
  }, [db, id]);

  const invite = async (f: FriendGarden) => {
    setBusy(f.id);
    try {
      await inviteFriend(db, id, f.id);
      setInvited((s) => new Set(s).add(f.id));
    } catch (e) {
      Alert.alert('초대하지 못했어요', e instanceof SocialError ? e.message : '잠시 뒤 다시 시도해 주세요.');
    } finally {
      setBusy(null);
    }
  };

  const today = toDateKey(new Date());

  return (
    <Paper scroll footer={<Button label="닫기" variant="soft" onPress={() => router.back()} />}>
      <Title style={styles.top}>친구와 함께하기</Title>
      {challenge ? (
        <Body style={styles.action}>
          {challenge.goalTitle} · {challenge.action}
        </Body>
      ) : null}
      <Body muted style={styles.help}>
        친구가 받아들이면 같은 할 일을 같은 날부터 7일 동안 함께해요. 서로 한 날이 오늘 화면에 보여요.
      </Body>

      {error ? <Body muted>{error}</Body> : null}
      {!friends && !error ? <ActivityIndicator color={color.plum} style={styles.loading} /> : null}
      {friends && friends.length === 0 ? (
        <View style={styles.empty}>
          <Body muted>아직 친구가 없어요. 친구 탭에서 코드를 주고받아 친구를 맺어 보세요.</Body>
          <Button
            label="친구 탭으로 가기"
            variant="soft"
            onPress={() => {
              router.back();
              router.navigate('/friends');
            }}
          />
        </View>
      ) : null}
      {friends?.map((f) => {
        const s = gardenSummary(f, today);
        const state = joined.has(f.id) ? '함께하는 중' : invited.has(f.id) ? '초대했어요' : null;
        return (
          <View key={f.id} style={styles.card}>
            <Fig stage={s.activeCount > 0 ? s.stage : 7} size={56} />
            <Body style={styles.name}>{f.nickname}</Body>
            {state ? (
              <Body muted style={styles.state}>
                {state} ✓
              </Body>
            ) : busy === f.id ? (
              <ActivityIndicator color={color.plum} />
            ) : (
              <Button label="초대" variant="soft" onPress={() => invite(f)} style={styles.invite} />
            )}
          </View>
        );
      })}
    </Paper>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  action: { fontFamily: font.title, fontSize: 18, marginTop: 4 },
  help: { marginTop: 6, marginBottom: 8 },
  loading: { marginTop: 40 },
  empty: { gap: 12, marginTop: 16 },
  card: {
    marginTop: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  name: { flex: 1, fontFamily: font.title, fontSize: 17 },
  state: { fontSize: 14 },
  invite: { minHeight: 44, paddingHorizontal: 18 },
});
