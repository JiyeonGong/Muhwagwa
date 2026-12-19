import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, Paper, Title } from '@/components/ui';
import { type GoalSummary, listGoals } from '@/data/db';
import { type FriendProfile, getMyFriendProfile, resetFriendCode, setNickname, SocialError } from '@/data/social';
import { progressOf, toDateKey } from '@/domain/challenge';
import { NICKNAME_MAX } from '@/domain/friends';
import { color, font } from '@/theme';

const message = (e: unknown) => (e instanceof SocialError ? e.message : '잠시 뒤 다시 시도해 주세요.');

/** 내 프로필: 별명, 친구 코드, 친구에게 보이는 내 모습 */
export default function MeScreen() {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [goals, setGoals] = useState<GoalSummary[]>([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    getMyFriendProfile()
      .then((p) => {
        setProfile(p);
        setName(p.nickname ?? '');
      })
      .catch(() => undefined);
    listGoals(db).then(setGoals);
  }, [db]);

  const saveName = async () => {
    try {
      await setNickname(name);
      setProfile((p) => (p ? { ...p, nickname: name.trim() } : p));
      setEditing(false);
    } catch (e) {
      Alert.alert('저장하지 못했어요', message(e));
    }
  };

  const reset = () =>
    Alert.alert('코드를 바꿀까요?', '예전 코드로는 더 이상 친구를 맺을 수 없어요. 이미 맺은 친구는 그대로예요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '바꾸기',
        onPress: async () => {
          try {
            const friendCode = await resetFriendCode();
            setProfile((p) => (p ? { ...p, friendCode } : p));
          } catch (e) {
            Alert.alert('바꾸지 못했어요', message(e));
          }
        },
      },
    ]);

  const today = toDateKey(new Date());
  const fruits = goals.reduce((n, g) => n + g.fruitCount, 0);
  const active = goals.filter((g) => g.active).length;

  return (
    <Paper scroll footer={<Button label="닫기" variant="soft" onPress={() => router.back()} />}>
      {!profile ? (
        <ActivityIndicator color={color.plum} style={styles.loading} />
      ) : (
        <>
          <View style={styles.head}>
            {editing ? (
              <View style={styles.editRow}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  maxLength={NICKNAME_MAX}
                  autoFocus
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => name.trim() && saveName()}
                  accessibilityLabel="별명"
                />
                <Button label="저장" variant="soft" disabled={!name.trim()} onPress={saveName} />
              </View>
            ) : (
              <>
                <Title>{profile.nickname ?? '별명 없음'}</Title>
                <Button label="별명 바꾸기" variant="text" onPress={() => setEditing(true)} style={styles.inline} />
              </>
            )}
            <Body muted>
              도전 {active}개 · 딴 무화과 {fruits}개
            </Body>
          </View>

          <View style={[styles.card, styles.codeCard]}>
            <Body muted style={styles.small}>
              내 친구 코드
            </Body>
            <Text
              style={styles.code}
              selectable
              accessibilityLabel={`내 친구 코드 ${profile.friendCode.split('').join(' ')}`}
            >
              {profile.friendCode}
            </Text>
            <Button
              label="코드 보내기"
              variant="soft"
              style={styles.stretch}
              onPress={() =>
                Share.share({
                  message: `무화과에서 같이 키워요 🌱\n친구 탭에서 내 코드를 넣어 주세요: ${profile.friendCode}`,
                })
              }
            />
            <Button label="코드 바꾸기" variant="text" onPress={reset} />
          </View>

          <Text style={styles.sectionTitle}>친구에게 보이는 내 정원</Text>
          <Body muted style={styles.small}>
            별명, 목표 이름, 매일 할 일, 한 날, 딴 무화과 수만 보여요. 실명·이메일·할 시간 메모·알림 시간은 보이지 않아요.
          </Body>
          {goals.map((g) => {
            const p = g.active ? progressOf(g.active.startDate, g.active.checkedDates, today) : null;
            return (
              <View key={g.id} style={[styles.card, styles.goal]}>
                <Fig stage={p ? p.stage : 7} size={56} />
                <View style={styles.flex}>
                  <Body style={styles.goalTitle}>{g.title}</Body>
                  <Body muted style={styles.small}>
                    {g.active ? g.active.action : '쉬는 중'} · 무화과 {g.fruitCount}개
                    {g.active?.togetherId ? ' · 친구와 함께' : ''}
                  </Body>
                </View>
              </View>
            );
          })}
        </>
      )}
    </Paper>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 80 },
  head: { marginTop: 8, gap: 2 },
  inline: { alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 32 },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.card,
    paddingHorizontal: 16,
    fontFamily: font.body,
    fontSize: 16,
    color: color.ink,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    marginTop: 12,
  },
  codeCard: { alignItems: 'center', gap: 10, marginTop: 20 },
  code: { fontFamily: font.title, fontSize: 34, letterSpacing: 6, color: color.plumDeep },
  stretch: { alignSelf: 'stretch' },
  sectionTitle: { fontFamily: font.title, fontSize: 18, color: color.ink, marginTop: 28, marginBottom: 4 },
  small: { fontSize: 13 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  goalTitle: { fontFamily: font.title, fontSize: 17 },
  flex: { flex: 1 },
});
