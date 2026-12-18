import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import type { GoalSummary } from '@/application/ports/repositories';
import { AppScreen } from '@/components/AppScreen';
import { Card, formStyles } from '@/components/FormControls';
import { NavLink } from '@/components/NavLink';
import { useAppServices, useChangeRevision } from '@/providers/app-providers';

const STATE_LABEL = {
  active: '진행 중',
  completed: '완료',
  draft: '설정 중',
  ended: '종료',
  paused: '쉬는 중',
} as const;

export default function GoalsScreen() {
  const services = useAppServices();
  const revision = useChangeRevision('goals', 'progress');
  const [goals, setGoals] = useState<GoalSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    services.listGoals().then(setGoals).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : '목표를 불러오지 못했습니다.');
    });
  }, [revision, services]);

  return (
    <AppScreen subtitle="목표의 상태와 연결된 실제 행동을 확인합니다." title="목표">
      {error ? <Text accessibilityRole="alert" style={formStyles.error}>{error}</Text> : null}
      {goals === null && !error ? <Text style={formStyles.helper}>목표를 불러오는 중입니다.</Text> : null}
      {goals?.length === 0 ? <Text style={formStyles.helper}>저장된 목표가 없습니다.</Text> : null}
      {goals?.map((goal) => (
        <Card key={goal.id}>
          <Text style={formStyles.heading}>{goal.title}</Text>
          <Text style={formStyles.text}>{STATE_LABEL[goal.state]} · {goal.actionTitle}</Text>
          {goal.directionTitle ? <Text style={formStyles.helper}>방향: {goal.directionTitle}</Text> : null}
          <NavLink href={{ pathname: '/goals/[goalId]', params: { goalId: goal.id } }} label="상세 보기" />
        </Card>
      ))}
      <NavLink href="/goals/new" label="새 목표 만들기" />
    </AppScreen>
  );
}
