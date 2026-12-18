import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, Paper, Title } from '@/components/ui';
import { useAuth } from '@/data/auth';
import { ActiveLimitError } from '@/data/db';
import {
  acceptInvite,
  addFriend,
  declineInvite,
  type FriendProfile,
  getFriendGardens,
  getInbox,
  getMyFriendProfile,
  markCheersSeen,
  refreshInboxCount,
  resetFriendCode,
  setNickname,
  SocialError,
} from '@/data/social';
import { useReload } from '@/data/useReload';
import { toDateKey } from '@/domain/challenge';
import { cheerText, type FriendGarden, gardenSummary, type Inbox, type Invite, NICKNAME_MAX } from '@/domain/friends';
import { color, font } from '@/theme';

const message = (e: unknown) => (e instanceof SocialError ? e.message : '잠시 뒤 다시 시도해 주세요.');

export default function FriendsScreen() {
  const { configured, session } = useAuth();
  if (!configured || !session) {
    return (
      <Paper>
        <Title style={styles.top}>친구</Title>
        <View style={styles.offline}>
          <Fig stage={3} size={140} />
          <Body muted style={styles.center}>
            서버에 연결되어 있지 않아요.{'\n'}로그인하면 친구와 무화과를 함께 키울 수 있어요.
          </Body>
        </View>
      </Paper>
    );
  }
  return <Friends />;
}

function Friends() {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [friends, setFriends] = useState<FriendGarden[] | null>(null);
  const [inbox, setInbox] = useState<Inbox>({ cheers: [], invites: [] });
  const [error, setError] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, f, i] = await Promise.all([getMyFriendProfile(), getFriendGardens(), getInbox()]);
      setProfile(p);
      setFriends(f);
      setInbox(i);
      setError(null);
      // 받은 응원은 이번에 보여 주고, 다음부터는 배지에서 뺀다
      if (i.cheers.length > 0) markCheersSeen().then(refreshInboxCount, () => undefined);
    } catch (e) {
      setError(message(e));
    }
  }, []);
  useReload(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!profile) {
    return (
      <Paper>
        <Title style={styles.top}>친구</Title>
        {error ? (
          <View style={styles.offline}>
            <Body muted style={styles.center}>
              {error}
            </Body>
            <Button label="다시 시도" variant="soft" onPress={load} />
          </View>
        ) : (
          <ActivityIndicator color={color.plum} style={styles.loading} />
        )}
      </Paper>
    );
  }

  if (!profile.nickname || editingName) {
    return (
      <NicknameSetup
        current={profile.nickname}
        onDone={(nickname) => {
          setProfile({ ...profile, nickname });
          setEditingName(false);
        }}
        onCancel={profile.nickname ? () => setEditingName(false) : undefined}
      />
    );
  }

  const today = toDateKey(new Date());

  const accept = async (inv: Invite) => {
    try {
      await acceptInvite(db, inv);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('함께 시작했어요', `${inv.nickname}님과 같은 7일 도전을 해요. 오늘 탭에서 서로 한 날이 보여요.`, [
        { text: '보러 가기', onPress: () => router.navigate('/') },
      ]);
      load();
    } catch (e) {
      Alert.alert(
        '함께하지 못했어요',
        e instanceof ActiveLimitError ? '7일 도전은 3개까지 함께 할 수 있어요. 하나를 마친 뒤 다시 눌러 주세요.' : message(e),
      );
    }
  };
  const decline = async (inv: Invite) => {
    try {
      await declineInvite(inv);
      load();
    } catch (e) {
      Alert.alert('잠시 뒤 다시 시도해 주세요', message(e));
    }
  };

  return (
    <Paper scroll>
      <View style={styles.header}>
        <Title style={styles.top}>친구</Title>
        <Button label={`${profile.nickname} · 별명 바꾸기`} variant="text" onPress={() => setEditingName(true)} />
      </View>
      <Body muted>친구의 정원을 구경하고 응원해요. 같은 7일 도전을 함께할 수도 있어요.</Body>
      {error ? <Body style={styles.error}>{error}</Body> : null}

      {inbox.cheers.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>받은 응원</Text>
          {inbox.cheers.map((c) => (
            <View key={c.id} style={[styles.card, styles.cheer]}>
              <Body style={styles.cheerText}>{cheerText(c.kind)}</Body>
              <Body muted style={styles.small}>
                {c.nickname}님이 보냈어요
              </Body>
            </View>
          ))}
        </View>
      ) : null}

      {inbox.invites.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>함께하자는 초대</Text>
          {inbox.invites.map((inv) => (
            <View key={inv.id} style={styles.card}>
              <Body muted style={styles.small}>
                {inv.nickname}님 · {inv.goalTitle}
              </Body>
              <Body style={styles.inviteAction}>{inv.action}</Body>
              <Body muted style={styles.small}>
                {startLabel(inv.startDate, today)} · 7일 동안 같이 해요
              </Body>
              <View style={styles.row}>
                <Button label="같이 하기" onPress={() => accept(inv)} style={styles.flex} />
                <Button label="괜찮아요" variant="text" onPress={() => decline(inv)} />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>친구 정원</Text>
        {friends && friends.length === 0 ? (
          <Body muted style={styles.small}>
            아직 친구가 없어요. 아래 내 코드를 친구에게 보내거나, 친구의 코드를 넣어 보세요.
          </Body>
        ) : null}
        {friends?.map((f) => {
          const s = gardenSummary(f, today);
          return (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              accessibilityHint="친구 정원을 봐요"
              onPress={() => router.push({ pathname: '/friend/[id]', params: { id: f.id } })}
              style={({ pressed }) => [styles.card, styles.friend, pressed && styles.pressed]}
            >
              <Fig stage={s.activeCount > 0 ? s.stage : 7} size={64} />
              <View style={styles.flex}>
                <Body style={styles.friendName}>{f.nickname}</Body>
                <Body muted style={styles.small}>
                  {s.activeCount > 0 ? `도전 ${s.activeCount}개 · 오늘 ${s.doneToday}개 했어요` : '쉬는 중'} · 무화과{' '}
                  {s.fruits}개
                </Body>
              </View>
              <Body muted>›</Body>
            </Pressable>
          );
        })}
      </View>

      <AddFriend onAdded={load} />
      <MyCode code={profile.friendCode} onChanged={(friendCode) => setProfile({ ...profile, friendCode })} />
    </Paper>
  );
}

function startLabel(startDate: string, today: string): string {
  if (startDate === today) return '오늘 시작';
  const [, m, d] = startDate.split('-').map(Number);
  return startDate < today ? `${m}월 ${d}일에 시작했어요` : `${m}월 ${d}일 시작`;
}

function NicknameSetup({
  current,
  onDone,
  onCancel,
}: {
  current: string | null;
  onDone: (nickname: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(current ?? '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await setNickname(name);
      onDone(name.trim());
    } catch (e) {
      Alert.alert('저장하지 못했어요', message(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Paper
      footer={
        <>
          <Button label="저장" disabled={!name.trim() || busy} onPress={save} />
          {onCancel ? <Button label="취소" variant="text" onPress={onCancel} /> : null}
        </>
      }
    >
      <Title style={styles.top}>친구에게 보일 별명</Title>
      <Body muted style={styles.help}>
        친구에게는 별명과 목표, 매일 할 일, 한 날만 보여요.{'\n'}실명과 이메일은 보이지 않아요.
      </Body>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="예: 무화과지기"
        placeholderTextColor={color.muted}
        style={styles.input}
        maxLength={NICKNAME_MAX}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => name.trim() && save()}
        accessibilityLabel="별명"
      />
      <Body muted style={styles.counter}>
        {name.trim().length} / {NICKNAME_MAX}
      </Body>
    </Paper>
  );
}

function AddFriend({ onAdded }: { onAdded: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const f = await addFriend(code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCode('');
      Alert.alert('친구가 되었어요', `이제 ${f.nickname}님의 정원을 볼 수 있어요.`);
      onAdded();
    } catch (e) {
      Alert.alert('친구를 추가하지 못했어요', message(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>친구 추가</Text>
      <View style={styles.row}>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="친구 코드 6자리"
          placeholderTextColor={color.muted}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={10}
          style={[styles.input, styles.flex, styles.codeInput]}
          returnKeyType="done"
          onSubmitEditing={() => code.trim() && add()}
          accessibilityLabel="친구 코드"
        />
        <Button label="추가" variant="soft" disabled={code.trim().length < 6 || busy} onPress={add} />
      </View>
    </View>
  );
}

function MyCode({ code, onChanged }: { code: string; onChanged: (code: string) => void }) {
  const share = () =>
    Share.share({ message: `무화과에서 같이 키워요 🌱\n친구 탭에서 내 코드를 넣어 주세요: ${code}` });
  const reset = () =>
    Alert.alert('코드를 바꿀까요?', '예전 코드로는 더 이상 친구를 맺을 수 없어요. 이미 맺은 친구는 그대로예요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '바꾸기',
        onPress: async () => {
          try {
            onChanged(await resetFriendCode());
          } catch (e) {
            Alert.alert('바꾸지 못했어요', message(e));
          }
        },
      },
    ]);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>내 친구 코드</Text>
      <View style={[styles.card, styles.codeCard]}>
        <Text style={styles.code} selectable accessibilityLabel={`내 친구 코드 ${code.split('').join(' ')}`}>
          {code}
        </Text>
        <Button label="코드 보내기" variant="soft" onPress={share} style={styles.stretch} />
        <Button label="코드 바꾸기" variant="text" onPress={reset} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  center: { textAlign: 'center' },
  offline: { alignItems: 'center', gap: 12, marginTop: 40 },
  loading: { marginTop: 60 },
  error: { color: color.plumDeep, marginTop: 8 },
  help: { marginTop: 6, marginBottom: 20 },
  counter: { textAlign: 'right', fontSize: 12, marginTop: 6 },
  section: { marginTop: 24, gap: 10 },
  sectionTitle: { fontFamily: font.title, fontSize: 18, color: color.ink },
  card: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 4,
  },
  cheer: { backgroundColor: color.plumSoft, borderColor: color.plumLine },
  cheerText: { fontFamily: font.serif, fontSize: 17, color: color.plumDeep },
  inviteAction: { fontFamily: font.title, fontSize: 18, lineHeight: 25 },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  friendName: { fontFamily: font.title, fontSize: 17 },
  pressed: { opacity: 0.8 },
  small: { fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  flex: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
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
  codeInput: { letterSpacing: 2, marginTop: 0 },
  codeCard: { alignItems: 'center', gap: 10 },
  code: { fontFamily: font.title, fontSize: 34, letterSpacing: 6, color: color.plumDeep },
});
