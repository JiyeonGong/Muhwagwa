// 7일 도전의 날짜 계산과 진행 상태. 화면·DB와 무관한 순수 함수만 둔다.

export const CHALLENGE_DAYS = 7;

/** 기기 현지 날짜 'YYYY-MM-DD' */
export type DateKey = string;

export type NextChoice = 'same' | 'lighter' | 'harder' | 'rest';

export function toDateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toUtcDay(key: DateKey): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

/** b - a (일). 서머타임과 무관하게 달력 날짜로 센다. */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round(toUtcDay(b) - toUtcDay(a));
}

export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
}

export type DayState = {
  date: DateKey;
  checked: boolean;
  isToday: boolean;
  isFuture: boolean;
};

export type ChallengeProgress = {
  /** 오늘이 몇 번째 날인지 (1~7). 7일이 지나면 7로 고정. */
  dayNumber: number;
  days: DayState[];
  checkedCount: number;
  checkedToday: boolean;
  /** 7일째 날 */
  isLastDay: boolean;
  /** 7일이 모두 지났다 */
  isOver: boolean;
  /** 무화과 그림 단계 0~7 */
  stage: number;
};

export function figStage(checkedCount: number): number {
  return Math.max(0, Math.min(CHALLENGE_DAYS, checkedCount));
}

export function progressOf(
  startDate: DateKey,
  checkedDates: readonly DateKey[],
  today: DateKey,
): ChallengeProgress {
  const checked = new Set(checkedDates);
  const offset = daysBetween(startDate, today);
  const days: DayState[] = Array.from({ length: CHALLENGE_DAYS }, (_, i) => {
    const date = addDays(startDate, i);
    return { date, checked: checked.has(date), isToday: i === offset, isFuture: i > offset };
  });
  const checkedCount = days.filter((d) => d.checked).length;
  return {
    dayNumber: Math.max(1, Math.min(CHALLENGE_DAYS, offset + 1)),
    days,
    checkedCount,
    checkedToday: checked.has(today) && offset >= 0 && offset < CHALLENGE_DAYS,
    isLastDay: offset === CHALLENGE_DAYS - 1,
    isOver: offset >= CHALLENGE_DAYS,
    stage: figStage(checkedCount),
  };
}

/** 오늘 체크할 수 있는지 (도전 기간 안) */
export function canCheckToday(startDate: DateKey, today: DateKey): boolean {
  const offset = daysBetween(startDate, today);
  return offset >= 0 && offset < CHALLENGE_DAYS;
}

/** 무화과 단계별 한마디 */
export function stageMessage(stage: number, checkedToday: boolean): string {
  if (!checkedToday && stage === 0) return '씨앗을 심었어요. 오늘 한 번 해 볼까요?';
  if (!checkedToday) return '오늘도 조금만 해 보면 무화과가 자라요.';
  const lines = [
    '씨앗을 심었어요.',
    '작은 열매가 맺혔어요.',
    '조금 더 자랐어요.',
    '햇빛을 듬뿍 받고 있어요.',
    '통통해지고 있어요.',
    '보랏빛이 돌기 시작했어요.',
    '거의 다 익었어요.',
    '무화과가 다 익었어요!',
  ];
  return lines[figStage(stage)];
}
