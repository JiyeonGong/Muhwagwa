import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Fig } from '@/components/Fig';
import { Body, Button, Paper, Title } from '@/components/ui';
import { SignInCanceled, signInForDev, signInWithApple, useAuth } from '@/data/auth';
import { PRIVACY_URL } from '@/links';
import { color, font } from '@/theme';

const CONSENT = [
  ['모으는 정보', 'Apple 계정 식별 정보, 이메일(Apple이 가린 주소일 수 있어요), 이름(선택), 내가 적은 목표·할 일·체크 기록·알림 시간, 친구 기능을 쓰면 별명·친구 목록·응원'],
  ['쓰는 곳', '로그인, 기록 백업과 여러 기기 동기화, 친구 기능, 더 나은 앱을 위한 이용 현황 확인'],
  ['보관 기간', '탈퇴하면 바로 지워요'],
  ['동의하지 않으면', '동의하지 않을 수 있지만, 이 경우 앱을 쓸 수 없어요'],
];

/** 앱을 처음 열면 Apple로 가입·로그인한다. 개인정보 수집·이용 동의가 먼저다. */
export default function LoginScreen() {
  const db = useSQLiteContext();
  const auth = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAvailable);
  }, []);

  // 이미 로그인돼 있으면 바로 앱으로
  useEffect(() => {
    if (auth.ready && (auth.session || !auth.configured)) router.replace('/');
  }, [auth]);

  const signIn = async (dev = false) => {
    setBusy(true);
    try {
      await (dev ? signInForDev(db, new Date()) : signInWithApple(db, new Date()));
      router.replace('/');
    } catch (e) {
      if (!(e instanceof SignInCanceled)) {
        Alert.alert('로그인하지 못했어요', '잠시 뒤 다시 시도해 주세요.\n' + String((e as Error).message ?? e));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper scroll>
      <View style={styles.head}>
        <Fig stage={7} size={180} />
        <Title style={styles.center}>무화과를 함께 키워요</Title>
        <Body muted style={styles.center}>
          가입하면 폰을 바꿔도 기록이 남고,{'\n'}친구와 함께 키울 수 있어요.
        </Body>
      </View>

      <View style={styles.consent}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed(!agreed)}
          style={styles.checkRow}
          hitSlop={6}
        >
          <View style={[styles.box, agreed && styles.boxOn]}>{agreed ? <Text style={styles.tick}>✓</Text> : null}</View>
          <Text style={styles.checkLabel}>[필수] 만 14세 이상이며, 개인정보 수집·이용에 동의해요</Text>
        </Pressable>
        <Button label={open ? '내용 접기' : '내용 보기'} variant="text" onPress={() => setOpen(!open)} style={styles.more} />
        {open ? (
          <View style={styles.table}>
            {CONSENT.map(([k, v]) => (
              <View key={k} style={styles.row}>
                <Text style={styles.rowKey}>{k}</Text>
                <Text style={styles.rowVal}>{v}</Text>
              </View>
            ))}
            <Button label="개인정보 처리방침 전체 보기" variant="text" onPress={() => Linking.openURL(PRIVACY_URL)} />
          </View>
        ) : null}
      </View>

      <View style={styles.action}>
        {busy ? (
          <ActivityIndicator color={color.plum} style={styles.apple} />
        ) : !available ? (
          <Body muted style={styles.center}>
            이 기기에서는 Apple 로그인을 쓸 수 없어요.
          </Body>
        ) : (
          <View style={!agreed && styles.disabled} pointerEvents={agreed ? 'auto' : 'none'}>
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={28}
              style={styles.apple}
              onPress={() => signIn()}
            />
          </View>
        )}
        {!agreed ? (
          <Body muted style={[styles.center, styles.small]}>
            동의에 체크하면 시작할 수 있어요
          </Body>
        ) : null}
        {__DEV__ ? (
          <Button
            label="(개발용) Apple 없이 들어가기"
            variant="text"
            disabled={!agreed || busy}
            onPress={() => signIn(true)}
          />
        ) : null}
      </View>
    </Paper>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 6, marginTop: 24 },
  center: { textAlign: 'center' },
  consent: {
    marginTop: 28,
    padding: 16,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: color.plumLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: color.plum, borderColor: color.plum },
  tick: { color: color.white, fontWeight: '700' },
  checkLabel: { fontFamily: font.body, fontSize: 15, color: color.ink, flex: 1 },
  more: { alignSelf: 'flex-start', minHeight: 32, paddingHorizontal: 0 },
  table: { gap: 8, marginTop: 4 },
  row: { gap: 2 },
  rowKey: { fontFamily: font.body, fontSize: 13, fontWeight: '700', color: color.ink },
  rowVal: { fontFamily: font.body, fontSize: 13, lineHeight: 19, color: color.muted },
  action: { marginTop: 24, gap: 8 },
  apple: { height: 56, width: '100%' },
  disabled: { opacity: 0.35 },
  small: { fontSize: 13 },
});
