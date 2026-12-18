import { formatTime, planReminders, shiftTime } from '@/domain/reminder';

describe('알림 시간', () => {
  it('한국어로 보여 준다', () => {
    expect(formatTime('08:00')).toBe('오전 8:00');
    expect(formatTime('12:30')).toBe('오후 12:30');
    expect(formatTime('00:05')).toBe('오전 12:05');
    expect(formatTime('21:30')).toBe('오후 9:30');
  });
  it('30분씩 옮기고 자정을 넘기면 돌아간다', () => {
    expect(shiftTime('21:30', 30)).toBe('22:00');
    expect(shiftTime('23:30', 30)).toBe('00:00');
    expect(shiftTime('00:00', -30)).toBe('23:30');
  });
});

describe('알림 예약 계획', () => {
  const base = { startDate: '2026-12-14', action: '10분 걷기', cue: '퇴근길에', time: '21:00' };

  it('한 날과 지난 시간은 빼고, 남은 날 + 수확 알림을 만든다', () => {
    // 12/18 오후 8시: 14·15·16·17 은 지났고, 18일은 아직 안 함
    const plan = planReminders({ ...base, checkedDates: ['2026-12-18'] }, new Date(2026, 11, 18, 20, 0));
    expect(plan.map((p) => p.at.getDate())).toEqual([19, 20, 21]);
    expect(plan[0].body).toBe('퇴근길에 10분 걷기, 오늘도 해 볼까요? 무화과가 기다려요.');
    expect(plan[1].body).toContain('7일째');
    expect(plan[2].body).toContain('무화과를 따러');
    expect(plan[0].at.getHours()).toBe(21);
  });

  it('오늘 아직 안 했고 시간이 남았으면 오늘도 알린다', () => {
    const plan = planReminders({ ...base, checkedDates: [] }, new Date(2026, 11, 18, 9, 0));
    expect(plan[0].at.getDate()).toBe(18);
    expect(plan).toHaveLength(4);
  });

  it('수확 시간이 지나면 아무것도 없다', () => {
    expect(planReminders({ ...base, checkedDates: [] }, new Date(2026, 11, 21, 21, 1))).toEqual([]);
  });
});
