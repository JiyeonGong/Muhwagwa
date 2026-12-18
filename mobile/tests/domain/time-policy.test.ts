import { toLocalDate } from '@/utils/system-platform';

describe('timezone policy', () => {
  test('maps the same instant to its intended local date', () => {
    const instant = new Date('2026-01-01T15:30:00.000Z');

    expect(toLocalDate(instant, 'Asia/Seoul')).toBe('2026-01-02');
    expect(toLocalDate(instant, 'America/Los_Angeles')).toBe('2026-01-01');
  });
});
