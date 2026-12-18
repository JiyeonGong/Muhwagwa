import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { OccurrenceListItem } from '@/application/ports/repositories';
import { AppScreen } from '@/components/AppScreen';
import {
  ActionButton,
  Card,
  ChoiceButton,
  Field,
  formStyles,
} from '@/components/FormControls';
import type { LogOutcome } from '@/domain/model';
import { useAppServices } from '@/providers/app-providers';

const OUTCOMES: { label: string; value: LogOutcome }[] = [
  { label: '완료', value: 'completed' },
  { label: '일부 실행', value: 'partial' },
  { label: '이번에는 건너뜀', value: 'skipped' },
  { label: '실행하지 못함', value: 'missed' },
];

export default function ActionLogScreen() {
  const { occurrenceId, goalId } = useLocalSearchParams<{
    goalId?: string;
    occurrenceId: string;
  }>();
  const services = useAppServices();
  const isAdHoc = occurrenceId === 'new';
  const [occurrence, setOccurrence] = useState<OccurrenceListItem | null | undefined>(
    isAdHoc ? null : undefined,
  );
  const [outcome, setOutcome] = useState<LogOutcome>('completed');
  const [actualValue, setActualValue] = useState('');
  const [actionLocalDate, setActionLocalDate] = useState(services.todayLocalDate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAdHoc || !occurrenceId) return;
    services.occurrence(occurrenceId).then((value) => {
      setOccurrence(value);
      if (value) {
        setActionLocalDate(value.plannedLocalDate);
        if (value.outcome) setOutcome(value.outcome);
        if (value.actualValue !== undefined) setActualValue(String(value.actualValue));
      }
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : '행동을 불러오지 못했습니다.');
    });
  }, [isAdHoc, occurrenceId, services]);

  const save = async () => {
    setSaving(true);
    setError(null);
    const parsedActual = actualValue.trim() ? Number(actualValue) : undefined;
    if (parsedActual !== undefined && (!Number.isFinite(parsedActual) || parsedActual < 0)) {
      setError('실제량은 0 이상의 숫자로 입력해 주세요.');
      setSaving(false);
      return;
    }
    try {
      if (isAdHoc) {
        if (!goalId) throw new Error('연결할 목표가 없습니다.');
        await services.createAdHocLog(goalId, { actionLocalDate, actualValue: parsedActual, outcome });
      } else {
        await services.saveLog({
          actionLocalDate,
          actualValue: parsedActual,
          expectedVersion: occurrence?.version,
          occurrenceId,
          outcome,
        });
      }
      router.back();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '기록을 저장하지 못했습니다.');
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!occurrence?.version) return;
    setSaving(true);
    setError(null);
    try {
      await services.deleteLog(occurrence.id, occurrence.version);
      router.back();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '기록을 삭제하지 못했습니다.');
      setSaving(false);
    }
  };

  const missedAllowed = isAdHoc || (occurrence?.plannedLocalDate ?? services.todayLocalDate) < services.todayLocalDate;

  return (
    <AppScreen
      subtitle={isAdHoc ? '예정에 없던 실제 행동도 별도 기록으로 남길 수 있습니다.' : '미기록, 일부 실행, 완료, 확인된 미실천을 구분합니다.'}
      title={occurrence?.outcome ? '기록 수정' : '행동 기록'}
    >
      {occurrence === undefined ? <Text style={formStyles.helper}>행동을 불러오는 중입니다.</Text> : null}
      {!isAdHoc && occurrence === null ? <Text style={formStyles.error}>행동을 찾을 수 없습니다.</Text> : null}
      {isAdHoc || occurrence ? (
        <>
          <Card>
            <Text style={formStyles.heading}>{occurrence?.actionTitle ?? '예정 외 행동'}</Text>
            {occurrence ? <Text style={formStyles.helper}>{occurrence.goalTitle} · 계획일 {occurrence.plannedLocalDate}</Text> : null}
            <View accessibilityRole="radiogroup" style={formStyles.row}>
              {OUTCOMES.filter((item) => item.value !== 'missed' || missedAllowed).map((item) => (
                <ChoiceButton key={item.value} label={item.label} onPress={() => setOutcome(item.value)} selected={outcome === item.value} />
              ))}
            </View>
            {!missedAllowed ? <Text style={formStyles.helper}>실행하지 못함은 기한이 지난 뒤 직접 확인할 수 있습니다.</Text> : null}
            <Field label="행동일 (YYYY-MM-DD)" onChangeText={setActionLocalDate} value={actionLocalDate} />
            {outcome === 'completed' || outcome === 'partial' ? (
              <Field keyboardType="decimal-pad" label={`실제량 (선택${occurrence?.unit ? `, ${occurrence.unit}` : ''})`} onChangeText={setActualValue} value={actualValue} />
            ) : null}
            {outcome === 'partial' ? <Text style={formStyles.helper}>일부 실행은 실행 횟수에는 포함되지만 완료 횟수에는 포함되지 않습니다.</Text> : null}
          </Card>
          {error ? <Text accessibilityRole="alert" style={formStyles.error}>{error}</Text> : null}
          <ActionButton disabled={saving} label="기록 저장" onPress={() => void save()} />
          {occurrence?.outcome && occurrence.version ? (
            <ActionButton disabled={saving} label="기록 삭제 후 미기록으로 돌리기" onPress={() => void remove()} secondary />
          ) : null}
          <ActionButton disabled={saving} label="취소" onPress={() => router.back()} secondary />
        </>
      ) : null}
    </AppScreen>
  );
}
