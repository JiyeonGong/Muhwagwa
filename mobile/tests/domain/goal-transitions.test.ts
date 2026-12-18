import { assertGoalTransition, canTransitionGoal } from '@/domain/goal-transitions';

describe('goal transitions', () => {
  test.each([
    ['draft', 'active'],
    ['active', 'paused'],
    ['active', 'completed'],
    ['active', 'ended'],
    ['paused', 'active'],
    ['completed', 'active'],
    ['ended', 'active'],
  ] as const)('allows %s -> %s', (from, to) => {
    expect(canTransitionGoal(from, to)).toBe(true);
    expect(() => assertGoalTransition(from, to)).not.toThrow();
  });

  test.each([
    ['draft', 'completed'],
    ['active', 'draft'],
    ['completed', 'paused'],
    ['ended', 'completed'],
  ] as const)('rejects %s -> %s', (from, to) => {
    expect(canTransitionGoal(from, to)).toBe(false);
    expect(() => assertGoalTransition(from, to)).toThrow('Goal transition is not allowed');
  });
});
