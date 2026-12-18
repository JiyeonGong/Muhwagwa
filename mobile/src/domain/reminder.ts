// 알림 시간 계산. 'HH:MM' 문자열로 저장하고, 도전 기간 동안 하루 한 번만 알린다.

import { addDays, CHALLENGE_DAYS, type DateKey } from '@/domain/challenge';

export type ReminderTime = string; // 'HH:MM'

export const REMINDER_PRESETS: ReminderTime[] = ['08:00', '12:30', '19:00', '21:30'];

export function parseTime(t: ReminderTime): { hour: number; minute: number } {
  const [hour, minute] = t.split(':').map(Number);
  return { hour, minute };
}

export function formatTime(t: ReminderTime): string {
  const { hour, minute } = parseTime(t);
  const ampm = hour < 12 ? '오전' : '오후';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${ampm} ${h}:${String(minute).padStart(2, '0')}`;
}

/** 30분 단위로 앞뒤로 옮긴다 (하루를 넘기면 돌아간다). */
export function shiftTime(t: ReminderTime, minutes: number): ReminderTime {
  const { hour, minute } = parseTime(t);
  const total = (((hour * 60 + minute + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export type PlannedReminder = { at: Date; body: string };

type PlanInput = {
  startDate: DateKey;
  checkedDates: readonly DateKey[];
  action: string;
  cue: string | null;
  time: ReminderTime;
};

function at(date: DateKey, time: ReminderTime): Date {
  const [y, m, d] = date.split('-').map(Number);
  const { hour, minute } = parseTime(time);
  return new Date(y, m - 1, d, hour, minute);
}

/**
 * 앞으로 보낼 알림 목록.
 * - 이미 한 날, 이미 지난 시간은 건너뛴다.
 * - 7일이 끝난 다음 날 같은 시간에 수확 알림을 한 번 보낸다.
 */
export function planReminders(input: PlanInput, now: Date): PlannedReminder[] {
  const checked = new Set(input.checkedDates);
  const what = input.cue ? `${input.cue} ${input.action}` : input.action;
  const out: PlannedReminder[] = [];
  for (let i = 0; i < CHALLENGE_DAYS; i++) {
    const day = addDays(input.startDate, i);
    const when = at(day, input.time);
    if (when <= now || checked.has(day)) continue;
    const body =
      i === CHALLENGE_DAYS - 1
        ? `오늘이 7일째예요. ${what}, 마지막으로 해 볼까요?`
        : `${what}, 오늘도 해 볼까요? 무화과가 기다려요.`;
    out.push({ at: when, body });
  }
  const harvest = at(addDays(input.startDate, CHALLENGE_DAYS), input.time);
  if (harvest > now) {
    out.push({ at: harvest, body: '7일이 끝났어요. 잘 익은 무화과를 따러 와요.' });
  }
  return out;
}
