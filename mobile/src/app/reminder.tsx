import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { ReminderPicker } from '@/components/ReminderPicker';
import { Body, Button, Paper, Title } from '@/components/ui';
import { type Challenge, getChallenge, setReminder } from '@/data/db';
import { requestSync } from '@/data/syncRunner';

/** 도전 하나의 알림 시간 바꾸기 */
export default function ReminderScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    getChallenge(db, id).then((c) => {
      setChallenge(c);
      setTime(c?.reminder ?? null);
    });
  }, [db, id]);

  const save = async () => {
    if (challenge) {
      await setReminder(db, challenge.id, time);
      requestSync(db);
    }
    router.back(); // 홈으로 돌아가면 알림을 다시 맞춘다
  };

  return (
    <Paper
      scroll
      footer={
        <>
          <Button label="저장" disabled={!challenge} onPress={save} />
          <Button label="닫기" variant="text" onPress={() => router.back()} />
        </>
      }
    >
      <Title style={styles.title}>언제 알려 드릴까요?</Title>
      <Body muted style={styles.help}>
        {challenge ? `'${challenge.action}'을 아직 안 한 날에만, 하루 한 번 알려 드려요.` : ''}
      </Body>
      <ReminderPicker value={time} onChange={setTime} />
    </Paper>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 8 },
  help: { marginTop: 6, marginBottom: 20 },
});
