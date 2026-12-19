import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { TogetherCard } from '@/components/TogetherCard';
import { Body, Button, Paper, Title } from '@/components/ui';
import { useAuth } from '@/data/auth';
import { ActiveLimitError, type Challenge, getActiveChallenges, MAX_ACTIVE, setCheck } from '@/data/db';
import {
  acceptInvite,
  addFriend,
  declineInvite,
  type FriendProfile,
  getFriendGardens,
  getInbox,
  getMyFriendProfile,
  getTogetherMembers,
  markCheersSeen,
  refreshInboxCount,
  setNickname,
  SocialError,
} from '@/data/social';
import { onRemoteChange, requestSync } from '@/data/syncRunner';
import { useReload } from '@/data/useReload';
import { progressOf, toDateKey } from '@/domain/challenge';
import {
  cheerText,
  type FriendGarden,
  gardenSummary,
  type Inbox,
  type Invite,
  NICKNAME_MAX,
  type TogetherMember,
} from '@/domain/friends';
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

/**
 * 친구 탭: 친구와 함께하는 도전(여기서 체크) → 받은 응원·초대 → 친구 목록(프로필) → 친구 추가.
 * 내 목표는 오늘 탭에만 나온다.
 */
function Friends() {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [friends, setFriends] = useState<FriendGarden[] | null>(null);
  const [inbox, setInbox] = useState<Inbox>({ cheers: [], invites: [] });
  const [together, setTogether] = useState<Challenge[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [members, setMembers] = useState<TogetherMember[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadLocal = useCallback(async () => {
    const list = await getActiveChallenges(db);
    setTogether(list.filter((c) => c.togetherId));
    setActiveCount(list.length);
  }, [db]);

  const load = useCallback(async () => {
    loadLocal();
    try {
      const [p, f, i, m] = await Promise.all([
        getMyFriendProfile(),
        getFriendGardens(),
        getInbox(),
        getTogetherMembers(),
      ]);
      setProfile(p);
      setFriends(f);
      setInbox(i);
      setMembers(m);
      setError(null);
      // 받은 응원은 이번에 보여 주고, 다음부터는 배지에서 뺀다
      if (i.cheers.length > 0) markCheersSeen().then(refreshInboxCount, () => undefined);
    } catch (e) {
      setError(message(e));
    }
  }, [loadLocal]);
  useReload(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => onRemoteChange(loadLocal), [loadLocal]);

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

  if (!profile.nickname) {
    return <NicknameSetup onDone={(nickname) => setProfile({ ...profile, nickname })} />;
  }

  const today = toDateKey(new Date());
  const canStart = activeCount < MAX_ACTIVE;

  const toggle = async (challengeId: string, date: string, checked: boolean) => {
    if (checked) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
    await setCheck(db, challengeId, date, checked);
    loadLocal();
    requestSync(db);
  };

  const accept = async (inv: Invite) => {
    try {
      await acceptInvite(db, inv);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      load();
    } catch (e) {
      Alert.alert(
        '함께하지 못했어요',
        e instanceof ActiveLimitError
          ? `7일 도전은 내 목표와 함께하는 도전을 합쳐 ${MAX_ACTIVE}개까지 할 수 있어요. 하나를 마친 뒤 다시 눌러 주세요.`
          : message(e),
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
        <Button label="내 프로필" variant="text" onPress={() => router.push('/me')} />
      </View>
      {error ? <Body style={styles.error}>{error}</Body> : null}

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

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>함께하는 도전</Text>
        {together.length === 0 ? (
          <Body muted style={styles.small}>
            친구와 같은 할 일을 7일 동안 함께해요. 서로 한 날이 여기에 보여요.
          </Body>
        ) : null}
        {together.map((c) => (
          <TogetherCard
            key={c.id}
            challenge={c}
            p={progressOf(c.startDate, c.checkedDates, today)}
            members={members.filter((m) => m.togetherId === c.togetherId)}
            today={today}
            onToggle={toggle}
          />
        ))}
        {friends && friends.length > 0 ? (
          canStart ? (
            <Button label="+ 친구와 함께 도전하기" variant="soft" onPress={() => router.push('/together')} />
          ) : (
            <Body muted style={styles.small}>
              7일 도전은 합쳐서 {MAX_ACTIVE}개까지 할 수 있어요. 하나를 마치면 새로 시작할 수 있어요.
            </Body>
          )
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>친구</Text>
        {friends && friends.length === 0 ? (
          <Body muted style={styles.small}>
            아직 친구가 없어요. 아래에서 내 코드를 보내거나, 친구의 코드를 넣어 보세요.
          </Body>
        ) : null}
        {friends?.map((f) => {
          const s = gardenSummary(f, today);
          return (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              accessibilityHint="친구 프로필을 봐요"
              onPress={() => router.push({ pathname: '/friend/[id]', params: { id: f.id } })}
              style={({ pressed }) => [styles.card, styles.friend, pressed && styles.pressed]}
            >
              <Fig stage={s.activeCount > 0 ? s.stage : 7} size={56} />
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

      <AddFriend code={profile.friendCode} onAdded={load} />
    </Paper>
  );
}

function startLabel(startDate: string, today: string): string {
  if (startDate === today) return '오늘 시작';
  const [, m, d] = startDate.split('-').map(Number);
  return startDate < today ? `${m}월 ${d}일에 시작했어요` : `${m}월 ${d}일 시작`;
}

function NicknameSetup({ onDone }: { onDone: (nickname: string) => void }) {
  const [name, setName] = useState('');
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
    <Paper footer={<Button label="저장" disabled={!name.trim() || busy} onPress={save} />}>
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

function AddFriend({ code: myCode, onAdded }: { code: string; onAdded: () => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const f = await addFriend(code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCode('');
      Alert.alert('친구가 되었어요', `이제 ${f.nickname}님의 프로필을 볼 수 있어요.`);
      onAdded();
    } catch (e) {
      Alert.alert('친구를 추가하지 못했어요', message(e));
    } finally {
      setBusy(false);
    }
  };
  const share = () => Share.share({ message: `무화과에서 같이 키워요 🌱\n친구 탭에서 내 코드를 넣어 주세요: ${myCode}` });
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
      <Button label={`내 코드 ${myCode} 보내기`} variant="text" onPress={share} />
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
  codeInput: { letterSpacing: 2 },
});
