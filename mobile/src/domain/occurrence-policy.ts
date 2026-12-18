export type ScheduleProjection = {
  endLocalDate?: string;
  kind: 'one_time' | 'recurring';
  startLocalDate: string;
  weekdaysMask?: number;
};

function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatLocalDate(value: Date): string {
  return [
    value.getUTCFullYear(),
    String(value.getUTCMonth() + 1).padStart(2, '0'),
    String(value.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

export function addLocalDays(localDate: string, days: number): string {
  const value = parseLocalDate(localDate);
  value.setUTCDate(value.getUTCDate() + days);
  return formatLocalDate(value);
}

export function projectOccurrenceDates(
  schedule: ScheduleProjection,
  horizonLocalDate: string,
): string[] {
  if (schedule.kind === 'one_time') {
    return schedule.startLocalDate <= horizonLocalDate ? [schedule.startLocalDate] : [];
  }

  if (!schedule.weekdaysMask) {
    throw new Error('반복 일정에는 요일이 필요합니다.');
  }

  const end =
    schedule.endLocalDate && schedule.endLocalDate < horizonLocalDate
      ? schedule.endLocalDate
      : horizonLocalDate;
  const dates: string[] = [];

  for (let date = schedule.startLocalDate; date <= end; date = addLocalDays(date, 1)) {
    const weekday = parseLocalDate(date).getUTCDay();
    if ((schedule.weekdaysMask & (1 << weekday)) !== 0) {
      dates.push(date);
    }
  }

  return dates;
}
