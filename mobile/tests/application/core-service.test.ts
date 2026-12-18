import { CoreService, type ChangeTopic } from '@/application/core-service';
import type { CoreRepository } from '@/application/ports/repositories';
import { FixedClock } from '../fixtures/clocks';

const validGoal = {
  actionTitle: 'Write for ten minutes',
  completionPolicy: 'manual' as const,
  goalKind: 'ongoing' as const,
  goalTitle: 'Write regularly',
  measurementType: 'duration' as const,
  scheduleKind: 'recurring' as const,
  startLocalDate: '2026-01-05',
  weekdaysMask: 1 << 1,
};

describe('CoreService', () => {
  it('validates recurring weekdays before repository writes', async () => {
    const createGoal = jest.fn();
    const repository = { createGoal } as unknown as CoreRepository;
    const service = new CoreService(
      repository,
      new FixedClock(new Date('2026-01-05T00:00:00.000Z'), 'Asia/Seoul'),
      { create: () => 'id-1' },
      { publish: jest.fn(), subscribe: jest.fn() },
    );

    await expect(
      service.createGoal({ ...validGoal, weekdaysMask: 0 }, true),
    ).rejects.toThrow('요일');
    expect(createGoal).not.toHaveBeenCalled();
  });

  it('publishes query invalidations only after a successful save', async () => {
    const publish = jest.fn<void, ChangeTopic[]>();
    const repository = {
      createGoal: jest.fn().mockResolvedValue('goal-1'),
    } as unknown as CoreRepository;
    const service = new CoreService(
      repository,
      new FixedClock(new Date('2026-01-05T00:00:00.000Z'), 'Asia/Seoul'),
      { create: () => 'id-1' },
      { publish, subscribe: jest.fn() },
    );

    await expect(service.createGoal(validGoal, true)).resolves.toBe('goal-1');
    expect(publish).toHaveBeenCalledWith('goals', 'today', 'progress');
  });
});
