import type { GoalState } from '@/domain/model';

export const GOAL_TRANSITIONS: Readonly<Record<GoalState, readonly GoalState[]>> = {
  active: ['paused', 'completed', 'ended'],
  completed: ['active'],
  draft: ['active'],
  ended: ['active'],
  paused: ['active', 'completed', 'ended'],
};

export function canTransitionGoal(from: GoalState, to: GoalState): boolean {
  return GOAL_TRANSITIONS[from].includes(to);
}

export function assertGoalTransition(from: GoalState, to: GoalState): void {
  if (!canTransitionGoal(from, to)) {
    throw new Error(`Goal transition is not allowed: ${from} -> ${to}`);
  }
}
