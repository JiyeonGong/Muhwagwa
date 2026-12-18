import { addDays, canCheckToday, daysBetween, figStage, progressOf, toDateKey } from '@/domain/challenge';

describe('날짜 계산', () => {
  it('현지 날짜로 키를 만든다', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('월·연도를 넘겨 더하고 뺀다', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});

describe('7일 진행 상태', () => {
  const start = '2026-12-14';
  it('첫날은 1일째, 아무것도 안 했으면 새싹', () => {
    const p = progressOf(start, [], start);
    expect(p.dayNumber).toBe(1);
    expect(p.stage).toBe(0);
    expect(p.days[0].isToday).toBe(true);
    expect(p.days.slice(1).every((d) => d.isFuture)).toBe(true);
  });
  it('한 날 수만큼 무화과가 자라고, 놓친 날이 있어도 줄지 않는다', () => {
    const p = progressOf(start, ['2026-12-14', '2026-12-16', '2026-12-17'], '2026-12-18');
    expect(p.dayNumber).toBe(5);
    expect(p.checkedCount).toBe(3);
    expect(p.stage).toBe(3);
    expect(p.checkedToday).toBe(false);
  });
  it('7일째와 7일이 지난 뒤를 구분한다', () => {
    expect(progressOf(start, [], '2026-12-20').isLastDay).toBe(true);
    const over = progressOf(start, [], '2026-12-21');
    expect(over.isOver).toBe(true);
    expect(over.dayNumber).toBe(7);
    expect(over.days.some((d) => d.isToday)).toBe(false);
  });
  it('도전 기간 밖의 기록은 세지 않는다', () => {
    expect(progressOf(start, ['2026-12-13', '2026-12-21'], '2026-12-21').checkedCount).toBe(0);
  });
  it('기간 안에서만 체크할 수 있다', () => {
    expect(canCheckToday(start, '2026-12-20')).toBe(true);
    expect(canCheckToday(start, '2026-12-21')).toBe(false);
  });
  it('단계는 0~7을 넘지 않는다', () => {
    expect(figStage(-1)).toBe(0);
    expect(figStage(9)).toBe(7);
  });
});
