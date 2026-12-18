import { type Href, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import type { GoalDetail } from '@/application/ports/repositories';
import { AppScreen } from '@/components/AppScreen';
import { Card, formStyles } from '@/components/FormControls';
import { NavLink } from '@/components/NavLink';
import { useAppServices, useChangeRevision } from '@/providers/app-providers';

export default function GoalDetailScreen() {
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const services = useAppServices();
  const revision = useChangeRevision('goals', 'progress');
  const [goal, setGoal] = useState<GoalDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!goalId) return;
    services.goalDetail(goalId).then(setGoal).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : '목표를 불러오지 못했습니다.');
    });
  }, [goalId, revision, services]);

  return (
    <AppScreen subtitle="계획과 실제 기록을 분리해 표시합니다." title={goal?.title ?? '목표 상세'}>
      {error ? <Text accessibilityRole="alert" style={formStyles.error}>{error}</Text> : null}
      {goal === undefined && !error ? <Text style={formStyles.helper}>목표를 불러오는 중입니다.</Text> : null}
      {goal === null ? <Text style={formStyles.error}>목표를 찾을 수 없습니다.</Text> : null}
      {goal ? (
        <>
          <Card>
            <Text style={formStyles.heading}>{goal.state} · {goal.kind}</Text>
            <Text style={formStyles.text}>{goal.actionTitle}</Text>
            <Text style={formStyles.helper}>{goal.startLocalDate}{goal.endLocalDate ? ` ~ ${goal.endLocalDate}` : '부터 계속'}</Text>
            <Text style={formStyles.helper}>일정: {goal.scheduleKind ?? 'Draft'} {goal.localTime ?? '시간 없음'}</Text>
            {goal.ifThenCueText ? <Text style={formStyles.text}>If {goal.ifThenCueText}, then {goal.actionTitle}</Text> : null}
          </Card>
          <Card>
            <Text style={formStyles.heading}>기본 누적 실천</Text>
            <Text style={formStyles.text}>실제 실행 {goal.executionCount}회</Text>
            <Text style={formStyles.text}>완료 {goal.completedCount}회 · 일부 실행은 완료와 구분</Text>
            <Text style={formStyles.helper}>예정 {goal.totalScheduled}회 · 기록 없음 {goal.unrecordedCount}회</Text>
          </Card>
          <Card>
            <Text style={formStyles.heading}>최근 행동</Text>
            {goal.recentOccurrences.length === 0 ? <Text style={formStyles.helper}>아직 예정이나 기록이 없습니다.</Text> : null}
            {goal.recentOccurrences.map((item) => (
              <NavLink
                key={item.id}
                href={{ pathname: '/occurrences/[occurrenceId]/log', params: { occurrenceId: item.id } } as Href}
                label={`${item.plannedLocalDate} · ${item.outcome ?? '기록 없음'}`}
              />
            ))}
          </Card>
          {goal.state === 'active' ? (
            <NavLink href={{ pathname: '/occurrences/[occurrenceId]/log', params: { occurrenceId: 'new', goalId: goal.id } } as Href} label="예정 외 행동 기록" />
          ) : null}
        </>
      ) : null}
      <NavLink href="/(tabs)/goals" label="목표 목록으로 돌아가기" />
    </AppScreen>
  );
}
