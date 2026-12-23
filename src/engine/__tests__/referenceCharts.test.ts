import { describe, expect, it } from 'vitest';
import { calculateSajuFromBirth, getTodayPillar, solarTermUtc, toBirthMoment } from '../manse';

/**
 * 기준 명식 회귀 테스트.
 * 기대값은 저장소 코드와 독립인 구현(VSOP87 절삭 태양 황경 + JDN 일진, scripts/gen_solar_terms.py와 같은 계산)으로 구했다.
 * 관례: 한국 시계 시각 입력, 절입 시각까지 반영, 23시부터 다음 날 일주(정자시 통설), 경도 보정 없음.
 * 사례는 절입 ±1일, 입춘 경계, 23시대 자시, 윤년, 1920년대·2090년대를 고루 담았다 (worklog/010 9장).
 */
const CASES: Array<[[number, number, number, number, number], string]> = [
  [[2024,2,4,17,0], '계묘 을축 무술 신유'],
  [[2024,2,4,18,0], '갑진 병인 무술 신유'],
  [[2025,2,3,23,30], '을사 무인 갑진 갑자'],
  [[2025,2,3,22,0], '갑진 정축 계묘 계해'],
  [[2024,3,5,12,0], '갑진 정묘 무진 무오'],
  [[2024,4,4,18,0], '갑진 무진 무술 신유'],
  [[2024,5,5,10,0], '갑진 기사 기사 기사'],
  [[2024,6,5,14,0], '갑진 경오 경자 계미'],
  [[2024,7,6,23,30], '갑진 신미 임신 경자'],
  [[1990,1,5,23,50], '기사 정축 신미 무자'],
  [[1924,2,5,9,0], '계해 을축 갑인 기사'],
  [[1988,7,15,0,30], '무진 기미 신미 무자'],
  [[2000,2,29,12,0], '경진 무인 정사 병오'],
  [[2096,2,29,7,0], '병진 경인 신사 임진'],
  [[2095,3,5,18,0], '을묘 기묘 경진 을유'],
  [[1920,1,1,0,30], '기미 병자 무오 임자'],
  [[2024,12,6,23,30], '갑진 을해 을사 병자'],
  [[2024,12,7,0,10], '갑진 을해 을사 병자'],
  [[2024,11,7,6,0], '갑진 갑술 을해 기묘'],
  [[1990,10,8,23,0], '경오 병술 정미 경자'],
];

const label = (p: { stem: string; branch: string }) => p.stem + p.branch;

describe('기준 명식 (독립 계산과 대조)', () => {
  it.each(CASES)('%j → %s', ([year, month, day, hour, minute], expected) => {
    const p = calculateSajuFromBirth({ year, month, day, hour, minute });
    expect([p.year, p.month, p.day, p.hour!].map(label).join(' ')).toBe(expected);
  });
});

describe('절입 테이블', () => {
  it('2024 입춘 절입은 02-04 17:27 KST (한국천문연구원 공개값)', () => {
    const kst = new Date(solarTermUtc(2024, 1) + 9 * 3600_000);
    expect(kst.toISOString().slice(0, 16)).toBe('2024-02-04T17:27');
  });
});

describe('시간대 처리', () => {
  it('1987 서머타임 시각은 1시간 빼서 시주를 정한다 (07:30 → 06:30 묘시)', () => {
    expect(toBirthMoment(1987, 8, 10, 7, 30).std.hour).toBe(6);
    const p = calculateSajuFromBirth({ year: 1987, month: 8, day: 10, hour: 7, minute: 30 });
    expect(p.hour?.branch).toBe('묘');
  });

  it('23시대 출생은 다음 날 일주와 그 날의 자시 천간을 쓴다', () => {
    const p = calculateSajuFromBirth({ year: 2024, month: 12, day: 6, hour: 23, minute: 30 });
    expect(label(p.day)).toBe('을사');
    expect(label(p.hour!)).toBe('병자');
  });

  it('오늘의 일진은 기기 시간대와 상관없이 한국 날짜 기준', () => {
    // 2024-12-06 16:00 UTC = 2024-12-07 01:00 KST → 12-07 을사일 (위 기준표의 2024-12-06 23:30 사례와 같은 날)
    expect(label(getTodayPillar(new Date(Date.UTC(2024, 11, 6, 16))))).toBe('을사');
  });
});

describe('절입 당일 + 시간 모름 안내', () => {
  it('입춘 당일이면 년주·월주 안내, 평일이면 안내 없음', () => {
    expect(calculateSajuFromBirth({ year: 2024, month: 2, day: 4, hour: null }).solarTermNotice).toContain('년주·월주');
    expect(calculateSajuFromBirth({ year: 2024, month: 3, day: 5, hour: null }).solarTermNotice).toContain('경칩');
    expect(calculateSajuFromBirth({ year: 2024, month: 3, day: 15, hour: null }).solarTermNotice).toBeUndefined();
    expect(calculateSajuFromBirth({ year: 2024, month: 2, day: 4, hour: 18 }).solarTermNotice).toBeUndefined();
  });
});

import { buildCharacterSaju } from '../traitMapper';
import { STEMS, BRANCHES } from '../manse';

describe('설정 추정 명식', () => {
  it('어떤 설정이 와도 60갑자에 있는 간지만 만든다 (천간·지지 홀짝 일치)', () => {
    const words = ['다정한 소꿉친구', '냉철한 재벌 회장 38세', '집착 광공 황제', '신비한 마법사', '듬직한 호위 기사 30대', ''];
    for (let i = 0; i < 300; i++) {
      const saju = buildCharacterSaju({
        plotId: `p${i}`,
        plotTitle: '',
        plotSummary: '',
        character: { id: 'c', name: `캐릭${i}`, description: words[i % words.length] }, sameAgeYear: 2000 });
      for (const p of [saju.year, saju.month, saju.day]) {
        const s = STEMS.findIndex((x) => x.ko === p.stem);
        const b = BRANCHES.findIndex((x) => x.ko === p.branch);
        expect(s % 2, `${p.label}`).toBe(b % 2);
      }
    }
  });
});

describe('표준시가 바뀐 해의 일주·시주', () => {
  const chart = (y: number, m: number, d: number, hour: number, minute: number, solarTimeCorrection = false) => {
    const s = calculateSajuFromBirth({ year: y, month: m, day: d, hour, minute, solarTimeCorrection, source: 'user_birth' });
    return [s.day, s.hour!].map((p) => p.stem + p.branch).join(' ');
  };

  it('1961년 8월 10일 +9:00 복귀 뒤에는 +9:00 시계로 본다', () => {
    expect(chart(1961, 12, 1, 23, 10)).toBe('기사 갑자');
    expect(chart(1961, 8, 9, 23, 10)).toBe(chart(1961, 8, 9, 23, 40));
  });

  it('1954년 3월 21일 +8:30 전환 뒤에는 +8:30 시계로 본다', () => {
    expect(chart(1954, 6, 1, 22, 40)).toBe('무자 계해');
    expect(toBirthMoment(1954, 3, 20, 12, 0).std.hour).toBe(12);
  });

  it('+8:30 시기의 서울 태양시 보정은 약 −2분이다', () => {
    expect(toBirthMoment(1958, 1, 10, 9, 10, true).std).toMatchObject({ hour: 9, minute: 8 });
    expect(toBirthMoment(2000, 1, 10, 9, 10, true).std).toMatchObject({ hour: 8, minute: 38 });
  });
});
