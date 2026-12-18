import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { GoalSummary, OccurrenceListItem } from '@/application/ports/repositories';
import { AppScreen } from '@/components/AppScreen';
import { Card, formStyles } from '@/components/FormControls';
import { NavLink } from '@/components/NavLink';
import { useAppServices, useChangeRevision } from '@/providers/app-providers';
import { tokens } from '@/theme/tokens';

const OUTCOME_LABEL = {
  completed: '완료',
  missed: '실행하지 못함',
  partial: '일부 실행',
  skipped: '이번에는 건너뜀',
} as const;

export default function TodayScreen() {
  const services = useAppServices();
  const revision = useChangeRevision('today', 'goals');
  const [occurrences, setOccurrences] = useState<OccurrenceListItem[] | null>(null);
  const [goals, setGoals] = useState<GoalSummary[]>([]);
  const [paused, setPaused] = useState<GoalSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([services.listToday(), services.listGoals(), services.listPausedGoals()])
      .then(([today, allGoals, pausedGoals]) => {
        if (!active) return;
        setOccurrences(today);
        setGoals(allGoals);
        setPaused(pausedGoals);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '오늘의 행동을 불러오지 못했습니다.');
      });
    return () => { active = false; };
  }, [revision, services]);

  return (
    <AppScreen subtitle={`${services.todayLocalDate} · ${services.timeZone} · 오프라인 저장`} title="오늘의 행동">
      {error ? <Text accessibilityRole="alert" style={formStyles.error}>{error}</Text> : null}
      {!error && occurrences === null ? <Text style={formStyles.helper}>오늘의 행동을 불러오는 중입니다.</Text> : null}
      {occurrences?.map((item) => (
        <Card key={item.id}>
          <Text style={formStyles.heading}>{item.actionTitle}</Text>
          <Text style={formStyles.text}>{item.goalTitle}</Text>
          <Text style={formStyles.helper}>
            {item.localTime ?? '시간 지정 없음'}
            {item.plannedValue !== undefined ? ` · ${item.plannedValue}${item.unit ?? ''}` : ''}
          </Text>
          <Text style={item.outcome ? styles.recorded : styles.unrecorded}>
            {item.outcome ? OUTCOME_LABEL[item.outcome] : '기록 없음'}
          </Text>
          <Link
            asChild
            href={{ pathname: '/occurrences/[occurrenceId]/log', params: { occurrenceId: item.id } } as Href}
          >
            <Pressable accessibilityRole="button" style={styles.logButton}>
              <Text style={styles.logButtonText}>{item.outcome ? '기록 수정' : '기록하기'}</Text>
            </Pressable>
          </Link>
          <Link href={{ pathname: '/goals/[goalId]', params: { goalId: item.goalId } }} style={styles.detailLink}>
            목표 상세
          </Link>
        </Card>
      ))}
      {occurrences?.length === 0 ? (
        <Card>
          <Text style={formStyles.heading}>{goals.length === 0 ? '아직 목표가 없습니다' : '오늘 예정된 행동이 없습니다'}</Text>
          <Text style={formStyles.helper}>기록이 없다는 이유로 실패나 미실천으로 처리하지 않습니다.</Text>
          {goals.filter((goal) => goal.state === 'active').map((goal) => (
            <NavLink
              key={goal.id}
              href={{ pathname: '/occurrences/[occurrenceId]/log', params: { occurrenceId: 'new', goalId: goal.id } } as Href}
              label={`${goal.actionTitle} 예정 외 기록`}
            />
          ))}
        </Card>
      ) : null}
      {paused.length > 0 ? (
        <Card>
          <Text style={formStyles.heading}>쉬는 중인 목표</Text>
          {paused.map((goal) => <Text key={goal.id} style={formStyles.text}>{goal.title}</Text>)}
        </Card>
      ) : null}
      <NavLink href="/goals/new" label="새 목표 만들기" />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  detailLink: { color: tokens.color.accent, fontWeight: '600', paddingVertical: 8 },
  logButton: { backgroundColor: tokens.color.accent, borderRadius: tokens.radius.medium, minHeight: 44, padding: 12 },
  logButtonText: { color: '#FFFFFF', fontWeight: '700', textAlign: 'center' },
  recorded: { color: tokens.color.accent, fontWeight: '700' },
  unrecorded: { color: tokens.color.muted, fontWeight: '700' },
});
