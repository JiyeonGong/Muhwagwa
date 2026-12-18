import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import {
  ActionButton,
  Card,
  ChoiceButton,
  Field,
  formStyles,
} from '@/components/FormControls';
import type { CompletionPolicy, GoalKind, MeasurementType } from '@/domain/model';
import type { DirectionSummary } from '@/application/ports/repositories';
import { useAppServices } from '@/providers/app-providers';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

function optionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export default function NewGoalScreen() {
  const services = useAppServices();
  const [goalTitle, setGoalTitle] = useState('');
  const [directionTitle, setDirectionTitle] = useState('');
  const [directionId, setDirectionId] = useState<string | undefined>();
  const [directions, setDirections] = useState<DirectionSummary[]>([]);
  const [goalKind, setGoalKind] = useState<GoalKind>('ongoing');
  const [startLocalDate, setStartLocalDate] = useState(services.todayLocalDate);
  const [endLocalDate, setEndLocalDate] = useState('');
  const [completionPolicy, setCompletionPolicy] = useState<CompletionPolicy>('manual');
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('');
  const [actionTitle, setActionTitle] = useState('');
  const [measurementType, setMeasurementType] = useState<MeasurementType>('completion');
  const [plannedValue, setPlannedValue] = useState('');
  const [unit, setUnit] = useState('');
  const [scheduleKind, setScheduleKind] = useState<'one_time' | 'recurring'>('one_time');
  const [weekdaysMask, setWeekdaysMask] = useState(127);
  const [localTime, setLocalTime] = useState('');
  const [ifThenCueText, setIfThenCueText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    services.listDirections().then(setDirections).catch(() => setDirections([]));
  }, [services]);

  const toggleWeekday = (index: number) => {
    setWeekdaysMask((current) => current ^ (1 << index));
  };

  const save = async (activate: boolean) => {
    setSaving(true);
    setError(null);
    try {
      const id = await services.createGoal(
        {
          actionTitle,
          completionPolicy,
          directionId,
          directionTitle,
          endLocalDate: endLocalDate || undefined,
          goalKind,
          goalTitle,
          ifThenCueText,
          ifThenCueType: 'situation',
          localTime: localTime || undefined,
          measurementType,
          plannedValue: optionalNumber(plannedValue),
          scheduleKind,
          startLocalDate,
          targetUnit: targetUnit || undefined,
          targetValue: optionalNumber(targetValue),
          unit: unit || undefined,
          weekdaysMask: scheduleKind === 'recurring' ? weekdaysMask : undefined,
        },
        activate,
      );
      router.replace(
        activate
          ? { pathname: '/goals/[goalId]', params: { goalId: id } }
          : '/(tabs)/goals',
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '목표를 저장하지 못했습니다.');
      setSaving(false);
    }
  };

  return (
    <AppScreen
      subtitle="방향은 선택 사항입니다. 목표와 실제 행동, 일정을 직접 정한 뒤 시작합니다."
      title="목표 만들기"
    >
      <Card>
        <Text style={formStyles.heading}>1. 방향과 목표</Text>
        {directions.length > 0 ? (
          <View style={formStyles.row}>
            <ChoiceButton label="방향 없이" onPress={() => { setDirectionId(undefined); setDirectionTitle(''); }} selected={!directionId && !directionTitle} />
            {directions.map((direction) => (
              <ChoiceButton
                key={direction.id}
                label={direction.title}
                onPress={() => { setDirectionId(direction.id); setDirectionTitle(''); }}
                selected={directionId === direction.id}
              />
            ))}
          </View>
        ) : null}
        <Field
          label="새 성장 방향 (선택)"
          onChangeText={(value) => { setDirectionId(undefined); setDirectionTitle(value); }}
          value={directionTitle}
        />
        <Field label="목표" onChangeText={setGoalTitle} placeholder="예: 꾸준히 글쓰기" value={goalTitle} />
        <View style={formStyles.row}>
          <ChoiceButton label="계속 운영" onPress={() => setGoalKind('ongoing')} selected={goalKind === 'ongoing'} />
          <ChoiceButton label="기간 목표" onPress={() => setGoalKind('finite')} selected={goalKind === 'finite'} />
        </View>
        <Field label="시작일 (YYYY-MM-DD)" onChangeText={setStartLocalDate} value={startLocalDate} />
        <Field label="종료 예정일 (선택)" onChangeText={setEndLocalDate} value={endLocalDate} />
        <Text style={formStyles.helper}>종료일이 되어도 목표를 자동 완료하지 않습니다.</Text>
      </Card>

      <Card>
        <Text style={formStyles.heading}>2. 완료 기준</Text>
        <View style={formStyles.row}>
          <ChoiceButton label="직접 확인" onPress={() => setCompletionPolicy('manual')} selected={completionPolicy === 'manual'} />
          <ChoiceButton label="횟수" onPress={() => setCompletionPolicy('target_occurrence_count')} selected={completionPolicy === 'target_occurrence_count'} />
          <ChoiceButton label="행동량" onPress={() => setCompletionPolicy('target_measure')} selected={completionPolicy === 'target_measure'} />
        </View>
        {completionPolicy !== 'manual' ? (
          <>
            <Field keyboardType="decimal-pad" label="목표량" onChangeText={setTargetValue} value={targetValue} />
            <Field label="목표 단위" onChangeText={setTargetUnit} value={targetUnit} />
          </>
        ) : null}
      </Card>

      <Card>
        <Text style={formStyles.heading}>3. 실제 행동</Text>
        <Field label="행동" onChangeText={setActionTitle} placeholder="예: 초안 20분 쓰기" value={actionTitle} />
        <View style={formStyles.row}>
          {(['completion', 'count', 'duration', 'quantity'] as const).map((value) => (
            <ChoiceButton key={value} label={value} onPress={() => setMeasurementType(value)} selected={measurementType === value} />
          ))}
        </View>
        {measurementType !== 'completion' ? (
          <>
            <Field keyboardType="decimal-pad" label="계획량 (선택)" onChangeText={setPlannedValue} value={plannedValue} />
            <Field label="단위" onChangeText={setUnit} value={unit} />
          </>
        ) : null}
      </Card>

      <Card>
        <Text style={formStyles.heading}>4. 실행 일정</Text>
        <View style={formStyles.row}>
          <ChoiceButton label="한 번" onPress={() => setScheduleKind('one_time')} selected={scheduleKind === 'one_time'} />
          <ChoiceButton label="요일 반복" onPress={() => setScheduleKind('recurring')} selected={scheduleKind === 'recurring'} />
        </View>
        {scheduleKind === 'recurring' ? (
          <View accessibilityRole="radiogroup" style={formStyles.row}>
            {WEEKDAYS.map((label, index) => (
              <ChoiceButton key={label} label={label} onPress={() => toggleWeekday(index)} selected={(weekdaysMask & (1 << index)) !== 0} />
            ))}
          </View>
        ) : null}
        <Field label="시간 (선택, HH:mm)" onChangeText={setLocalTime} value={localTime} />
      </Card>

      <Card>
        <Text style={formStyles.heading}>5. If-Then (선택)</Text>
        <Field label="어떤 상황이면 이 행동을 할까요?" onChangeText={setIfThenCueText} value={ifThenCueText} />
        <Text style={formStyles.helper}>비워 두어도 목표를 시작할 수 있으며 일정이나 알림과는 별개입니다.</Text>
      </Card>

      {error ? <Text accessibilityRole="alert" style={formStyles.error}>{error}</Text> : null}
      <ActionButton disabled={saving} label="목표 시작" onPress={() => void save(true)} />
      <ActionButton disabled={saving} label="Draft로 저장" onPress={() => void save(false)} secondary />
    </AppScreen>
  );
}
