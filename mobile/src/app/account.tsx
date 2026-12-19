import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { Body, Button, Paper, Title } from '@/components/ui';
import { deleteAccount, signOut, useAuth } from '@/data/auth';
import { getSetting } from '@/data/db';
import { LAST_SYNCED_KEY } from '@/data/sync';
import { requestSync } from '@/data/syncRunner';
import { PRIVACY_URL } from '@/links';
import { color, font } from '@/theme';

function ago(iso: string | null): string {
  if (!iso) return '아직 없어요';
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.round(min / 60)}시간 전`;
  return `${Math.round(min / 1440)}일 전`;
}

/** 계정: 내 정보, 동기화, 로그아웃, 계정 삭제, 개인정보 처리방침 */
export default function AccountScreen() {
  const db = useSQLiteContext();
  const { configured, session } = useAuth();
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => getSetting(db, LAST_SYNCED_KEY).then(setLastSynced);
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const user = session?.user;
  const name = (user?.user_metadata?.full_name as string | undefined) || null;

  const confirmSignOut = () =>
    Alert.alert('로그아웃할까요?', '기록은 계정에 안전하게 남아 있어요. 다시 로그인하면 그대로 볼 수 있어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        onPress: async () => {
          setBusy(true);
          await signOut(db);
          router.dismissAll();
        },
      },
    ]);

  const confirmDelete = () =>
    Alert.alert('계정을 삭제할까요?', '모든 목표와 기록, 딴 무화과가 지워지고 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () =>
          Alert.alert('정말 삭제할까요?', '한 번 더 확인할게요.', [
            { text: '취소', style: 'cancel' },
            {
              text: '계정 삭제',
              style: 'destructive',
              onPress: async () => {
                setBusy(true);
                try {
                  await deleteAccount(db);
                  router.dismissAll();
                } catch (e) {
                  setBusy(false);
                  Alert.alert('삭제하지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.\n' + String(e));
                }
              },
            },
          ]),
      },
    ]);

  return (
    <Paper scroll footer={<Button label="닫기" variant="text" onPress={() => router.back()} />}>
      <Title style={styles.title}>계정</Title>

      <View style={styles.card}>
        {configured && user ? (
          <>
            <Body style={styles.name}>{name ?? 'Apple 계정'}</Body>
            {user.email ? <Body muted style={styles.small}>{user.email}</Body> : null}
            <Body muted style={styles.small}>마지막 백업: {ago(lastSynced)}</Body>
            <Button
              label="지금 백업하기"
              variant="soft"
              disabled={busy}
              style={styles.syncButton}
              onPress={async () => {
                setBusy(true);
                await requestSync(db);
                await refresh();
                setBusy(false);
              }}
            />
          </>
        ) : (
          <Body muted>서버가 연결되지 않아 이 기기에만 저장하고 있어요. (개발 모드)</Body>
        )}
      </View>

      <Button label="개인정보 처리방침" variant="text" onPress={() => Linking.openURL(PRIVACY_URL)} style={styles.link} />

      {configured && user ? (
        <View style={styles.danger}>
          <Button label="로그아웃" variant="soft" disabled={busy} onPress={confirmSignOut} />
          <Button label="계정 삭제" variant="text" disabled={busy} onPress={confirmDelete} />
        </View>
      ) : null}
    </Paper>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  card: {
    marginTop: 16,
    padding: 18,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 4,
  },
  name: { fontFamily: font.title, fontSize: 19 },
  small: { fontSize: 13 },
  syncButton: { marginTop: 10, minHeight: 48 },
  link: { marginTop: 16, alignSelf: 'flex-start', paddingHorizontal: 0 },
  danger: { marginTop: 32, gap: 8 },
});
