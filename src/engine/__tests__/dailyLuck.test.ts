import { describe, expect, it } from 'vitest';
import { calculateSajuFromBirth, calculateTenGod, getTodayPillar } from '../manse';
import { branchRelation } from '../compatibility';
import { computeDailyLuck } from '../dailyLuck';
import { generateDailyFortune } from '../promptGenerator';
import { buildCharacterSaju } from '../traitMapper';

const user = calculateSajuFromBirth({ year: 1999, month: 4, day: 12, hour: null, source: 'user_birth' });
const partner = calculateSajuFromBirth({ year: 1996, month: 8, day: 3, hour: null, source: 'profile_birth' });
const days = (from: Date, n: number) =>
  Array.from({ length: n }, (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12));
const base = new Date(2026, 11, 1);

describe('오늘의 운세 = 일진을 내 일주·캐릭터 일주에 대 보는 일운', () => {
  it('나의 오늘은 오늘 일간이 내 일간에게 무슨 십신인지로 정해진다 (열흘이면 십신 10개가 한 번씩)', () => {
    const seen = new Set<string>();
    for (const d of days(base, 10)) {
      const luck = computeDailyLuck({ user, character: partner, characterName: '유기사', date: d });
      const expected = calculateTenGod(user.dayMaster, getTodayPillar(d));
      expect(luck.myTenGod).toBe(expected.name);
      seen.add(luck.myTenGod);
    }
    expect(seen.size).toBe(10);
  });

  it('나의 오늘은 캐릭터와 상관없이 같고, 우리 사이 풀이만 캐릭터마다 달라진다', () => {
    const other = calculateSajuFromBirth({ year: 2001, month: 1, day: 20, hour: null, source: 'profile_birth' });
    const d = new Date(2026, 11, 22, 12);
    const a = computeDailyLuck({ user, character: partner, characterName: 'A', date: d });
    const b = computeDailyLuck({ user, character: other, characterName: 'B', date: d });
    expect(a.myTitle).toBe(b.myTitle);
    expect(a.myTenGod).toBe(b.myTenGod);
    // 두 캐릭터 일주가 달라 오늘 받는 십신과 우리 사이 풀이가 모두 다르다 (이 날짜·생일 조합에서 확인한 값)
    expect(a.charTenGod).not.toBe(b.charTenGod);
    expect(a.relationTitle).not.toBe(b.relationTitle);
  });

  it('일진 지지가 캐릭터 일지와 충인 날은 육합인 날보다 반전이 크고 설렘은 낮다', () => {
    const all = days(base, 12).map((d) => ({
      d,
      rel: branchRelation(getTodayPillar(d).branch, partner.day.branch),
      luck: computeDailyLuck({ user, character: partner, characterName: '유기사', date: d }),
    }));
    const clash = all.find((x) => x.rel === 'clash')!;
    const harmony = all.find((x) => x.rel === 'harmony')!;
    expect(clash).toBeTruthy();
    expect(harmony).toBeTruthy();
    expect(clash.luck.reasons.some((r) => r.text.includes('충') && r.tone === 'minus')).toBe(true);
    expect(harmony.luck.reasons.some((r) => r.text.includes('육합') && r.tone === 'plus')).toBe(true);
    expect(clash.luck.scores.twist).toBeGreaterThan(harmony.luck.scores.twist);
    expect(harmony.luck.scores.love).toBeGreaterThan(clash.luck.scores.love);
  });

  it('점수는 0~100 안에 있고, 같은 날 같은 두 사람이면 늘 같다', () => {
    for (const d of days(base, 60)) {
      const l1 = computeDailyLuck({ user, character: partner, characterName: 'X', date: d });
      const l2 = computeDailyLuck({ user, character: partner, characterName: 'X', date: d });
      expect(l1).toEqual(l2);
      for (const v of Object.values(l1.scores)) {
        expect(v).toBeGreaterThanOrEqual(5);
        expect(v).toBeLessThanOrEqual(99);
      }
    }
  });

  it('행운의 색은 내 사주에서 가장 적은 기운의 색이다', () => {
    const luck = computeDailyLuck({ user, character: partner, characterName: 'X', date: base });
    expect(luck.luckyElement).toBe(user.weakElement);
  });

  it('생일 없는 캐릭터는 우리 사이 풀이를 추정으로 표시한다', () => {
    const inferred = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '루', description: '다정하고 차분한 성격' },
      sameAgeYear: 1999,
    });
    const luck = computeDailyLuck({ user, character: inferred, characterName: '루', date: base });
    expect(luck.estimated).toBe(true);
    expect(computeDailyLuck({ user, character: partner, characterName: 'X', date: base }).estimated).toBe(false);
  });

  it('generateDailyFortune 점수·키워드가 일운 결과에서 나온다', () => {
    const d = new Date(2026, 11, 22, 12);
    const daily = generateDailyFortune({ user, character: partner, characterName: '유기사', date: d });
    const luck = computeDailyLuck({ user, character: partner, characterName: '유기사', date: d });
    expect(daily.luck).toEqual(luck);
    expect(daily.loveScore).toBe(luck.scores.love);
    expect(daily.talkScore).toBe(luck.scores.talk);
    expect(daily.twistScore).toBe(luck.scores.twist);
    expect(daily.conditionTemp).toBe(luck.scores.temp);
  });
});

describe('나이 정보가 없는 캐릭터는 나와 동갑으로 계산한다', () => {
  it('생일만 있고 나이·연도가 없으면 내 출생 연도로 만세력을 돌린다', () => {
    const saju = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '하린', description: '생일: 3월 5일. 밝은 성격' },
      sameAgeYear: 1999,
    });
    const expected = calculateSajuFromBirth({ year: 1999, month: 3, day: 5, hour: null });
    expect(saju.source).toBe('profile_birth');
    expect(saju.year.label).toBe(expected.year.label);
    expect(saju.day.label).toBe(expected.day.label);
    expect(saju.birthLabel).toContain('동갑');
  });

  it('나이가 적혀 있으면 나이가 우선한다', () => {
    const saju = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '하린', description: '생일: 3월 5일, 나이: 30살' },
      sameAgeYear: 1999,
      referenceYear: 2026,
    });
    expect(saju.year.label).toBe(calculateSajuFromBirth({ year: 1996, month: 3, day: 5, hour: null }).year.label);
    expect(saju.birthLabel).not.toContain('동갑');
  });

  it('생일도 나이도 없으면 년주(띠)를 내 출생 연도 간지로 맞춘다', () => {
    const saju = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '루', description: '다정하고 차분한 성격' },
      sameAgeYear: 1999,
    });
    expect(saju.source).toBe('trait_inferred');
    expect(saju.year.stem + saju.year.branch).toBe('기묘'); // 1999년 = 기묘년
    expect(saju.birthLabel).toContain('동갑');
  });
});

describe('리뷰 반영 회귀', () => {
  it('입춘 전(1월) 출생 사용자와 동갑인 캐릭터의 띠는 사용자 실제 년주와 같다', () => {
    const janUser = calculateSajuFromBirth({ year: 1995, month: 1, day: 15, hour: null });
    expect(janUser.year.stem + janUser.year.branch).toBe('갑술'); // 입춘 전이라 1994년 간지
    const saju = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '루', description: '차분한 성격' },
      sameAgeYear: 1995,
      sameAgeYearPillar: janUser.year,
    });
    expect(saju.year.stem + saju.year.branch).toBe('갑술');
  });

  it('2월 29일 생일을 평년 동갑 연도로 계산하면 2월 28일로 보고 라벨에 밝힌다', () => {
    const saju = buildCharacterSaju({
      plotId: 'p',
      plotTitle: 't',
      plotSummary: '',
      character: { id: 'c', name: '하린', description: '생일: 2월 29일' },
      sameAgeYear: 1995,
    });
    expect(saju.day.label).toBe(calculateSajuFromBirth({ year: 1995, month: 2, day: 28, hour: null }).day.label);
    expect(saju.birthLabel).toContain('평년');
  });

  it('우리 사이 설명은 일주가 아니라 일지끼리의 관계라고 적고, 근거에 같은 기분 문장을 되풀이하지 않는다', () => {
    for (const d of days(base, 12)) {
      const luck = computeDailyLuck({ user, character: partner, characterName: '유기사', date: d });
      expect(luck.relationDesc).not.toContain('일주와');
      expect(luck.reasons.some((r) => r.text.includes(luck.charMood))).toBe(false);
    }
  });

  it('날짜 라벨은 기기 시간대와 상관없이 일진과 같은 한국 날짜다', () => {
    // 한국 2026-12-22 08:00 = UTC 2026-12-21 23:00
    const d = new Date(Date.UTC(2026, 11, 21, 23, 0));
    const daily = generateDailyFortune({ user, character: partner, characterName: 'X', date: d });
    expect(daily.dateLabel).toBe('2026.12.22');
    expect(daily.todayPillar.label).toBe(getTodayPillar(d).label);
  });
});
