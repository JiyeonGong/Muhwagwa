import { addLocalDays, projectOccurrenceDates } from '@/domain/occurrence-policy';

describe('occurrence schedule projection', () => {
  it('projects a one-time schedule once', () => {
    expect(
      projectOccurrenceDates(
        { kind: 'one_time', startLocalDate: '2026-03-08' },
        '2026-06-01',
      ),
    ).toEqual(['2026-03-08']);
  });

  it('projects only selected recurring weekdays', () => {
    const mondayAndWednesday = (1 << 1) | (1 << 3);
    expect(
      projectOccurrenceDates(
        {
          endLocalDate: '2026-01-11',
          kind: 'recurring',
          startLocalDate: '2026-01-05',
          weekdaysMask: mondayAndWednesday,
        },
        '2026-02-01',
      ),
    ).toEqual(['2026-01-05', '2026-01-07']);
  });

  it('keeps local calendar dates stable across DST boundaries', () => {
    expect(addLocalDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addLocalDays('2026-11-01', 1)).toBe('2026-11-02');
  });

  it('requires weekdays for a recurring schedule', () => {
    expect(() =>
      projectOccurrenceDates({ kind: 'recurring', startLocalDate: '2026-01-01' }, '2026-01-02'),
    ).toThrow('요일');
  });
});
