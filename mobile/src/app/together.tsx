import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { Body, Button, Chip, Paper, Title } from '@/components/ui';
import { ActiveLimitError, MAX_ACTIVE } from '@/data/db';
import { createTogether, getFriendGardens, SocialError } from '@/data/social';
import { toDateKey } from '@/domain/challenge';
import type { FriendGarden } from '@/domain/friends';
import { color, font } from '@/theme';

const GOAL_EXAMPLES = ['건강', '공부', '독서', '마음 챙기기'];
const ACTION_EXAMPLES = ['10분 걷기', '한 페이지 읽기', '물 한 컵 마시기', '단어 5개 외우기'];

/** 친구와 함께하는 7일 도전 만들기: 친구 고르기 → 목표·매일 할 일 → 초대. 내 목표와는 따로 친구 탭에 보인다. */
export default function TogetherScreen() {
  const db = useSQLiteContext();
  const { friend } = useLocalSearchParams<{ friend?: string }>();
  const [friends, setFriends] = useState<FriendGarden[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set(friend ? [friend] : []));
  const [goal, setGoal] = useState('');
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getFriendGardens()
      .then(setFriends)
      .catch(() => setError('친구 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));
  }, []);

  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const ready = picked.size > 0 && goal.trim() && action.trim() && !busy;
  const start = async () => {
    setBusy(true);
    try {
      await createTogether(db, { goalTitle: goal, action, startDate: toDateKey(new Date()) }, [...picked]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      Alert.alert(
        '시작하지 못했어요',
        e instanceof ActiveLimitError
          ? `7일 도전은 내 목표와 함께하는 도전을 합쳐 ${MAX_ACTIVE}개까지 할 수 있어요.`
          : e instanceof SocialError
            ? e.message
            : '잠시 뒤 다시 시도해 주세요.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Paper
        scroll
        footer={
          <>
            <Button label={busy ? '초대하는 중…' : '초대하고 오늘 시작하기'} disabled={!ready} onPress={start} />
            <Button label="닫기" variant="text" onPress={() => router.back()} />
          </>
        }
      >
        <Title style={styles.top}>친구와 함께 도전하기</Title>
        <Body muted style={styles.help}>
          같은 할 일을 오늘부터 7일 동안 함께해요. 내 목표와는 따로 친구 탭에서 서로의 7일을 봐요.
        </Body>

        <Body style={styles.label}>누구와 함께할까요?</Body>
        {error ? <Body muted>{error}</Body> : null}
        {!friends && !error ? <ActivityIndicator color={color.plum} /> : null}
        {friends && friends.length === 0 ? (
          <Body muted>아직 친구가 없어요. 친구 탭에서 코드를 주고받아 친구를 맺어 보세요.</Body>
        ) : null}
        <View style={styles.chips}>
          {friends?.map((f) => (
            <Chip key={f.id} label={f.nickname} selected={picked.has(f.id)} onPress={() => toggle(f.id)} />
          ))}
        </View>

        <Body style={styles.label}>함께 키울 목표</Body>
        <TextInput
          value={goal}
          onChangeText={setGoal}
          placeholder="예: 건강"
          placeholderTextColor={color.muted}
          style={styles.input}
          maxLength={40}
          accessibilityLabel="함께 키울 목표"
        />
        <View style={styles.chips}>
          {GOAL_EXAMPLES.map((g) => (
            <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />
          ))}
        </View>

        <Body style={styles.label}>매일 할 일</Body>
        <TextInput
          value={action}
          onChangeText={setAction}
          placeholder="예: 10분 걷기"
          placeholderTextColor={color.muted}
          style={styles.input}
          maxLength={60}
          accessibilityLabel="매일 할 일"
        />
        <View style={styles.chips}>
          {ACTION_EXAMPLES.map((a) => (
            <Chip key={a} label={a} selected={action === a} onPress={() => setAction(a)} />
          ))}
        </View>
      </Paper>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { marginTop: 8 },
  help: { marginTop: 6 },
  label: { fontFamily: font.title, fontSize: 17, marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  input: {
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
});
