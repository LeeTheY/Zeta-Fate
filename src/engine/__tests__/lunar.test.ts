import { describe, expect, it } from 'vitest';
import { lunarToSolar } from '../lunar';
import { buildCharacterSaju, parseBirthFromText } from '../traitMapper';

const iso = (y: number, m: number, d: number, leap = false) => {
  const s = lunarToSolar(y, m, d, leap);
  return s && `${s.year}-${String(s.month).padStart(2, '0')}-${String(s.day).padStart(2, '0')}`;
};

describe('음력 → 양력', () => {
  it.each([
    [1985, 1, 1, '1985-02-20'], [1997, 1, 1, '1997-02-08'], [2024, 1, 1, '2024-02-10'], [2025, 1, 1, '2025-01-29'],
    [1997, 8, 15, '1997-09-16'], [2006, 8, 15, '2006-10-06'], [2017, 8, 15, '2017-10-04'], [2025, 8, 15, '2025-10-06'],
  ])('설날·추석 %i년 %i월 %i일 → %s', (y, m, d, expected) => expect(iso(y, m, d)).toBe(expected));

  it.each([[2020, 4, '2020-05-23'], [2023, 2, '2023-03-22'], [2025, 6, '2025-07-25']])('윤달 %i년 윤%i월 1일 → %s', (y, m, expected) =>
    expect(iso(y, m, 1, true)).toBe(expected)
  );

  it('음력 섣달 생일은 다음 해 양력이 될 수 있다', () => expect(iso(2024, 12, 29)).toBe('2025-01-28'));

  it('삭이 자정 직전(23:58)이던 2017년 음력 2월은 2월 26일에 시작한다', () => {
    expect(iso(2017, 2, 1)).toBe('2017-02-26');
    expect(iso(2017, 2, 30)).toBe('2017-03-27');
    expect(iso(2017, 1, 29)).toBe('2017-02-25');
    expect(iso(2017, 1, 30)).toBeUndefined();
  });

  it('없는 날짜는 비운다', () => {
    expect(iso(2024, 1, 30)).toBeUndefined(); // 29일까지인 달
    expect(iso(2025, 5, 1, true)).toBeUndefined();
    expect(iso(2025, 13, 1)).toBeUndefined();
  });
});

describe('소개글의 음력 생일', () => {
  const lunar = { month: 3, day: 5, lunar: true };
  it.each([
    ['생일: 음력 3월 5일', lunar],
    ['음력 생일: 3월 5일', lunar],
    ['생일: 3월 5일(음력)', lunar],
    ['생일: 3월 5일 (음)', lunar],
    ['생일은 음력으로 3월 5일', lunar],
    ['음력 3월 5일생', lunar],
    ['생일: 음력 1998.03.05', { ...lunar, year: 1998 }],
    ['생일: 음력 2025년 윤6월 1일', { year: 2025, month: 6, day: 1, lunar: true, leap: true }],
    ['생일: 음력 2월 30일', { month: 2, day: 30, lunar: true }],
    ['생일: 음력 3월 5일 (양력 4월 1일)', lunar],
    ['생일: 양력 3월 5일', { month: 3, day: 5 }],
    ['생일: 3월 5일 (음력 2월 7일)', { month: 3, day: 5 }],
    ['생일: 3월 5일 음악을 좋아한다', { month: 3, day: 5 }],
  ])('%s', (text, expected) => expect(parseBirthFromText(text)).toEqual(expected));

  const build = (description: string, override?: Parameters<typeof buildCharacterSaju>[0]['override']) =>
    buildCharacterSaju({ plotId: 'p', plotTitle: '', plotSummary: '', character: { id: 'c', name: '이안', description }, override, sameAgeYear: 1997 });

  it('양력으로 바꿔 사주를 세우고 라벨에 둘 다 밝힌다', () => {
    const viaLunar = build('생일: 음력 1997년 8월 15일');
    expect(viaLunar.day).toEqual(build('생일: 1997년 9월 16일').day);
    expect(viaLunar.birthLabel).toBe('음력 1997년 8월 15일 (양력 1997.09.16)');
  });

  it('연도가 없으면 정한 연도의 음력으로 바꾼다', () => {
    expect(build('생일: 음력 8월 15일').day).toEqual(build('생일: 1997년 9월 16일').day);
  });

  it('정한 연도에 없는 윤달·30일은 가장 가까운 날로 계산한다', () => {
    expect(build('생일: 음력 윤8월 15일').day).toEqual(build('생일: 1997년 9월 16일').day);
    expect(build('생일: 음력 1월 30일').source).toBe('profile_birth');
  });

  it('직접 입력한 음력 생일도 라벨에 밝힌다', () => {
    const p = build('', { year: 1997, month: 9, day: 16, lunar: { year: 1997, month: 8, day: 15, leap: false } });
    expect(p.birthLabel).toBe('음력 1997년 8월 15일 (양력 1997.09.16 · 직접 설정)');
  });
});
