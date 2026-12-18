import {
  cheerText,
  gardenSummary,
  normalizeCode,
  parseGardens,
  parseInbox,
  parseMembers,
} from '@/domain/friends';

describe('친구 기능 화면 규칙', () => {
  it('친구 코드는 띄어쓰기·하이픈·소문자를 정리한다', () => {
    expect(normalizeCode(' ab3-k9z ')).toBe('AB3K9Z');
  });

  it('응원 문구는 정해진 것만, 모르는 것은 기본 문구', () => {
    expect(cheerText('clap')).toBe('잘하고 있어요 👏');
    expect(cheerText('???')).toBe('응원해요!');
  });

  it('서버 정원 응답을 앱 모양으로 바꾸고 요약한다', () => {
    const [f] = parseGardens([
      {
        id: 'u1',
        nickname: '민수',
        cheered_today: false,
        goals: [
          {
            id: 'g1',
            title: '영어',
            fruits: 2,
            active: { id: 'c1', action: '문장', start_date: '2026-12-16', together_id: null, checked: ['2026-12-16', '2026-12-18'] },
          },
          { id: 'g2', title: '운동', fruits: 1, active: null },
        ],
      },
    ]);
    expect(f.goals[0].active).toMatchObject({ startDate: '2026-12-16', checkedDates: ['2026-12-16', '2026-12-18'] });
    expect(gardenSummary(f, '2026-12-18')).toEqual({ stage: 2, activeCount: 1, doneToday: 1, fruits: 3 });
  });

  it('빈 응답·빠진 값에도 깨지지 않는다', () => {
    expect(parseGardens(null)).toEqual([]);
    expect(parseInbox(null)).toEqual({ cheers: [], invites: [] });
    expect(parseGardens([{ id: 'u', nickname: null, goals: null }])[0]).toMatchObject({ nickname: '친구', goals: [] });
    expect(parseMembers([{ together_id: 't', user_id: 'u', nickname: '수아', checked: ['2026-12-18'] }])).toEqual([
      { togetherId: 't', userId: 'u', nickname: '수아', checkedDates: ['2026-12-18'] },
    ]);
    expect(
      parseInbox({
        cheers: [{ id: 'c', from_id: 'u', nickname: '민수', kind: 'cheer', created_at: 'x' }],
        invites: [{ id: 'i', from_id: 'u', nickname: '민수', goal_title: '영어', action: '문장', start_date: '2026-12-17', together_id: 't' }],
      }).invites[0],
    ).toMatchObject({ goalTitle: '영어', togetherId: 't' });
  });
});
