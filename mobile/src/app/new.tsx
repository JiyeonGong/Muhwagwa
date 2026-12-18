import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { ReminderPicker } from '@/components/ReminderPicker';
import { Body, Button, Chip, Paper, Title } from '@/components/ui';
import { type Goal, listGoals, startChallenge } from '@/data/db';
import { toDateKey } from '@/domain/challenge';
import { formatTime } from '@/domain/reminder';
import { color, font } from '@/theme';

const ACTION_EXAMPLES = ['5분만 하기', '한 페이지 읽기', '10분 걷기', '단어 5개 외우기', '물 한 컵 마시기'];
const CUE_EXAMPLES = ['아침에 일어나서', '점심 먹고 나서', '퇴근길에', '자기 전에'];
const HINTS: Record<string, string> = {
  lighter: '지난번보다 조금 더 작게 줄여 볼까요?',
  harder: '지난번보다 한 걸음만 더 해 볼까요?',
};

type Params = { goalId?: string; action?: string; cue?: string; reminder?: string; hint?: string };

export default function NewChallengeScreen() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<Params>();
  const presetGoalId = params.goalId ? Number(params.goalId) : undefined;

  const [step, setStep] = useState(presetGoalId ? 2 : 1);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalId, setGoalId] = useState<number | undefined>(presetGoalId);
  const [goalTitle, setGoalTitle] = useState('');
  const [action, setAction] = useState(params.action ?? '');
  const [cue, setCue] = useState(params.cue ?? '');
  const [reminder, setReminder] = useState<string | null>(params.reminder || null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listGoals(db).then(setGoals);
  }, [db]);

  const goalName = goalId != null ? goals.find((g) => g.id === goalId)?.title : goalTitle.trim();
  const canNext = step === 1 ? !!goalName : step === 2 ? !!action.trim() : true;

  const next = async () => {
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    setSaving(true);
    await startChallenge(db, {
      goalId,
      goalTitle,
      action,
      cue,
      reminder,
      startDate: toDateKey(new Date()),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismissTo('/');
  };

  const back = () => (step > 1 ? setStep(step - 1) : router.back());

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Paper
        scroll
        footer={
          <>
            <Button
              label={step < 3 ? '다음' : '씨앗 심기'}
              disabled={!canNext || saving}
              onPress={next}
            />
            <Button label={step > 1 ? '이전' : '닫기'} variant="text" onPress={back} />
          </>
        }
      >
        <Body muted style={styles.step}>
          {step} / 3
        </Body>

        {step === 1 ? (
          <>
            <Title>어떤 목표를 키워 볼까요?</Title>
            <Body muted style={styles.help}>
              크고 막연해도 괜찮아요. 방향만 정해요.
            </Body>
            {goals.length > 0 ? (
              <View style={styles.chips}>
                {goals.map((g) => (
                  <Chip
                    key={g.id}
                    label={g.title}
                    selected={goalId === g.id}
                    onPress={() => {
                      setGoalId(g.id);
                      setGoalTitle('');
                    }}
                  />
                ))}
              </View>
            ) : null}
            <TextInput
              value={goalTitle}
              onChangeText={(t) => {
                setGoalTitle(t);
                setGoalId(undefined);
              }}
              placeholder={goals.length > 0 ? '새 목표 적기' : '예: 영어로 말하기'}
              placeholderTextColor={color.muted}
              style={styles.input}
              maxLength={40}
              returnKeyType="next"
              onSubmitEditing={() => canNext && next()}
              accessibilityLabel="목표"
            />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Title>7일 동안 매일 할 작은 일은요?</Title>
            <Body muted style={styles.help}>
              {params.hint && HINTS[params.hint]
                ? HINTS[params.hint]
                : `'${goalName ?? '목표'}'를 위해 하루에 한 번, 부담 없이 할 수 있을 만큼만요.`}
            </Body>
            <TextInput
              value={action}
              onChangeText={setAction}
              placeholder="예: 영어 문장 하나 소리 내어 말하기"
              placeholderTextColor={color.muted}
              style={styles.input}
              maxLength={60}
              autoFocus={!action}
              accessibilityLabel="매일 할 일"
            />
            <View style={styles.chips}>
              {ACTION_EXAMPLES.map((a) => (
                <Chip key={a} label={a} selected={action === a} onPress={() => setAction(a)} />
              ))}
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Title>언제 하면 좋을까요?</Title>
            <Body muted style={styles.help}>
              정해 두면 잊지 않기 쉬워요. 건너뛰어도 괜찮아요.
            </Body>
            <View style={styles.chips}>
              {CUE_EXAMPLES.map((c) => (
                <Chip key={c} label={c} selected={cue === c} onPress={() => setCue(cue === c ? '' : c)} />
              ))}
            </View>
            <TextInput
              value={cue}
              onChangeText={setCue}
              placeholder="직접 적기"
              placeholderTextColor={color.muted}
              style={styles.input}
              maxLength={40}
              accessibilityLabel="언제 할지"
            />
            <Body style={styles.subhead}>알려 드릴까요?</Body>
            <Body muted style={styles.subhelp}>
              7일 동안 하루 한 번만, 아직 안 한 날에만 알려 드려요.
            </Body>
            <ReminderPicker value={reminder} onChange={setReminder} />
            <View style={styles.summary}>
              <Body muted style={styles.summaryLabel}>
                {goalName}
              </Body>
              <Body style={styles.summaryAction}>{action.trim()}</Body>
              {cue.trim() ? <Body muted>{cue.trim()}</Body> : null}
              {reminder ? <Body muted>매일 {formatTime(reminder)}에 알림</Body> : null}
              <Body muted style={styles.summaryNote}>
                오늘부터 7일 동안, 할 때마다 무화과가 자라요.
              </Body>
            </View>
          </>
        ) : null}
      </Paper>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  step: { fontSize: 13, marginTop: 8, marginBottom: 4 },
  help: { marginTop: 6, marginBottom: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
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
  subhead: { fontFamily: font.title, fontSize: 18, marginTop: 28 },
  subhelp: { marginTop: 2, marginBottom: 10, fontSize: 13 },
  summary: {
    marginTop: 24,
    padding: 18,
    borderRadius: 20,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
    gap: 4,
  },
  summaryLabel: { fontSize: 13 },
  summaryAction: { fontFamily: font.title, fontSize: 19, lineHeight: 26 },
  summaryNote: { marginTop: 8, fontSize: 13 },
});
