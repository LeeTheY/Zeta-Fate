import { describe, expect, it } from 'vitest';
import {
  buildPillar,
  calculateSajuFromBirth,
  calculateTenGod,
  ELEMENT_ORDER,
  getDayPillar,
  getMonthPillar,
  getYearPillar,
  isValidSolarDate,
  STEMS,
} from '../manse';
import { buildCharacterSaju, parseAgeFromText, parseBirthFromText } from '../traitMapper';
import { COMPAT_WEIGHTS, evaluateCompatibility } from '../compatibility';
import { generateDailyFortune } from '../promptGenerator';
import { APPROACH_OPTIONS, simulateCharacterReaction } from '../reactionSimulator';
import { josa } from '../../shared/korean';

describe('Saju Manse Engine (Real Calendar & Boundary Hardening)', () => {
  it('matches known reference dates (1900-01-01 갑술, 2024-01-01 계묘·갑자·갑자)', () => {
    expect(getDayPillar(1900, 1, 1).label).toBe('갑술(甲戌)');
    expect(getYearPillar(2024, 1, 1).label).toBe('계묘(癸卯)');
    expect(getMonthPillar(2024, 1, 1).label).toBe('갑자(甲子)');
    expect(getDayPillar(2024, 1, 1).label).toBe('갑자(甲子)');
  });

  it('transitions month and year pillars accurately across Sohan and Ipchun', () => {
    expect(getMonthPillar(2024, 1, 15).label).toBe('을축(乙丑)');
    expect(getYearPillar(2024, 2, 3).label).toBe('계묘(癸卯)');
    // 2024 입춘 절입 = 02-04 17:27 KST (한국천문연구원): 그 전후로 년주가 바뀐다
    expect(getYearPillar(2024, 2, 4, 17, 0).label).toBe('계묘(癸卯)');
    expect(getYearPillar(2024, 2, 4, 18, 0).label).toBe('갑진(甲辰)');
  });

  it('validates leap years and rejects invalid calendar dates', () => {
    expect(isValidSolarDate(2024, 2, 29)).toBe(true);
    expect(isValidSolarDate(2023, 2, 29)).toBe(false);
    expect(isValidSolarDate(2024, 4, 31)).toBe(false);
    expect(isValidSolarDate(1899, 1, 1)).toBe(false);
    expect(isValidSolarDate(Number.NaN, 5, 15)).toBe(false);
  });

  it('never crashes on extreme or NaN inputs and handles late-night hour (23h)', () => {
    const weird = calculateSajuFromBirth({
      year: Number.NaN,
      month: 99,
      day: -5,
      hour: Number.POSITIVE_INFINITY,
    });
    expect(weird.dayMaster.label).toBeTruthy();

    const lateNight = calculateSajuFromBirth({ year: 1998, month: 7, day: 15, hour: 23 });
    expect(lateNight.hour?.branch).toBe('자');
    expect(Object.values(lateNight.elementCounts).reduce((a, b) => a + b, 0)).toBe(8);
  });

  it('calculates all 10 Ten Gods (십신) accurately from Gab-Wood day master', () => {
    const gab = { stemElement: STEMS[0].element, yinYang: STEMS[0].yinYang };
    const expectedKeys = [
      'bigyeon',   // 갑
      'geopjae',   // 을
      'siksin',    // 병
      'sanggwan',  // 정
      'pyeonjae',  // 무
      'jeongjae',  // 기
      'pyeongwan', // 경
      'jeonggwan', // 신
      'pyeonin',   // 임
      'jeongin',   // 계
    ];
    STEMS.forEach((stem, idx) => {
      const res = calculateTenGod(gab, { stemElement: stem.element, yinYang: stem.yinYang });
      expect(res.key).toBe(expectedKeys[idx]);
    });
  });
});

describe('Character Trait Mapper, Birth Parser & Edge Cases', () => {
  it('parses diverse Korean birth date and age formats safely', () => {
    expect(parseBirthFromText('생일: 1996년 3월 5일')).toEqual({ year: 1996, month: 3, day: 5 });
    expect(parseBirthFromText('생일: 96.03.05')).toEqual({ year: 1996, month: 3, day: 5 });
    expect(parseBirthFromText('생일 | 12.25')).toEqual({ month: 12, day: 25 });
    expect(parseBirthFromText('생일: 0305')).toEqual({ month: 3, day: 5 });
    // 존재하지 않는 날짜는 무시
    expect(parseBirthFromText('생일: 2023.02.29')).toBeUndefined();
    expect(parseAgeFromText('남자/38세/190cm/S그룹 회장')).toBe(38);
    expect(parseAgeFromText('외형 30대/183cm')).toBe(33);
  });

  it('handles empty, emoji-only, and huge (100k chars) descriptions safely', () => {
    const huge = '다정 '.repeat(40000);
    const resHuge = buildCharacterSaju({
      plotId: 'huge-plot',
      plotTitle: '대형 테스트',
      plotSummary: huge,
      character: { id: 'h1', name: '✨🔥', description: huge }, sameAgeYear: 2000 });
    expect(resHuge.source).toBe('trait_inferred');
    expect(resHuge.dayMaster.label).toBeTruthy();

    const emptyA = buildCharacterSaju({
      plotId: '',
      plotTitle: '',
      plotSummary: '',
      character: { id: 'e1', name: '', description: '' }, sameAgeYear: 2000 });
    const emptyB = buildCharacterSaju({
      plotId: '',
      plotTitle: '',
      plotSummary: '',
      character: { id: 'e1', name: '', description: '' }, sameAgeYear: 2000 });
    expect(emptyA.dayMaster.label).toBe(emptyB.dayMaster.label);
  });

  it('respects 3-tier priority: user_override > profile_birth > trait_inferred', () => {
    const withBirth = buildCharacterSaju({
      plotId: 'p1',
      plotTitle: '서도혁',
      plotSummary: '재벌 회장',
      character: { id: 'c1', name: '서도혁', description: '생일: 1988.11.09 / 냉철한 회장' }, sameAgeYear: 2000 });
    expect(withBirth.source).toBe('profile_birth');

    const overridden = buildCharacterSaju({
      plotId: 'p1',
      plotTitle: '서도혁',
      plotSummary: '재벌 회장',
      character: { id: 'c1', name: '서도혁', description: '생일: 1988.11.09' },
      override: { year: 1995, month: 5, day: 20 }, sameAgeYear: 2000 });
    expect(overridden.source).toBe('user_override');

    // 잘못된 override 날짜는 무시하고 다음 순위로 fallback
    const badOverride = buildCharacterSaju({
      plotId: 'p1',
      plotTitle: '서도혁',
      plotSummary: '재벌 회장',
      character: { id: 'c1', name: '서도혁', description: '냉철하고 완벽한 원칙주의 회장' },
      override: { year: 2023, month: 2, day: 29 }, sameAgeYear: 2000 });
    expect(badOverride.source).toBe('trait_inferred');
    expect(badOverride.dominantElement).toBe('metal');
  });
});

describe('Compatibility (All 5x5 Element Matrix & Pair Mode) & Fate Cards', () => {
  it('evaluates every 5x5 element pair cleanly within valid bounds', () => {
    const sampleProfiles = ELEMENT_ORDER.map((el, idx) => {
      const p = buildPillar(idx * 2, idx * 2);
      return {
        year: p,
        month: p,
        day: p,
        dayMaster: p,
        elementCounts: { wood: 1, fire: 1, earth: 1, metal: 1, water: 1, [el]: 3 },
        dominantElement: el,
        weakElement: ELEMENT_ORDER[(idx + 2) % 5],
        archetypeTitle: el,
        summary: el,
        personalityTags: ['태그1', '태그2'],
        bestMatchDesc: '잘 맞는 유형',
        dopamineMatchDesc: '도파민 유형',
        source: 'user_birth' as const,
      };
    });

    for (const a of sampleProfiles) {
      for (const b of sampleProfiles) {
        const res = evaluateCompatibility(a, b, '캐릭터B', { selfName: '캐릭터A', isCharacterPair: true });
        expect(res.score).toBeGreaterThanOrEqual(COMPAT_WEIGHTS.min);
        expect(res.score).toBeLessThanOrEqual(99);
        expect(res.subScores.romance).toBeGreaterThanOrEqual(45);
        expect(res.subScores.communication).toBeGreaterThanOrEqual(45);
        expect(res.subScores.tension).toBeGreaterThanOrEqual(45);
        expect(res.subScores.longevity).toBeGreaterThanOrEqual(45);
        expect(res.qaItems).toHaveLength(4);
        expect(res.scoreBreakdown.length).toBeGreaterThanOrEqual(2);
        expect(res.plainRelationType).toBeTruthy();
        expect(res.tenGodToPartner.name).toBeTruthy();
        expect(res.tenGodToSelf.name).toBeTruthy();
        expect(res.trianglePrompt).toContain('캐릭터A');
        expect(res.trianglePrompt).toContain('캐릭터B');
      }
    }
  });

  it('generates element-varied prompts and 3 deterministic fate cards', () => {
    const user = calculateSajuFromBirth({ year: 1999, month: 4, day: 12, hour: null });
    const woodChar = buildCharacterSaju({
      plotId: 'p3',
      plotTitle: '이중원',
      plotSummary: '다정하고 순애보적인 30살 선배',
      character: { id: 'c3', name: '이중원', description: '나이: 30살, 다정하고 따뜻한 성격' }, sameAgeYear: 2000 });
    const metalChar = buildCharacterSaju({
      plotId: 'p4',
      plotTitle: '서도혁',
      plotSummary: '냉철하고 완벽주의적인 재벌 회장',
      character: { id: 'c4', name: '서도혁', description: '남자/38세/냉철/원칙/재벌 회장' }, sameAgeYear: 2000 });

    const date = new Date(2026, 11, 22);
    const woodDaily = generateDailyFortune({ user, character: woodChar, characterName: '이중원', date });
    const metalDaily = generateDailyFortune({ user, character: metalChar, characterName: '서도혁', date });

    expect(woodDaily.prompts).toHaveLength(3);
    expect(woodDaily.prompts[0].scenes.length).toBeGreaterThanOrEqual(3);
    expect(woodDaily.goodKeywords).toHaveLength(2);
    expect(woodDaily.conditionTemp).toBeGreaterThanOrEqual(55);
    expect(woodDaily.fateCards).toHaveLength(3);
    expect(new Set(woodDaily.fateCards.map((c) => c.id)).size).toBe(3);
    expect(woodDaily.luckyColor.hex).toMatch(/^#/);
    expect(woodDaily.prompts[0].text).not.toBe(
      metalDaily.prompts[0].text.replaceAll('서도혁', '이중원')
    );
  });

  it('inflects Korean postpositions (josa) naturally without parenthetical AI artifacts', () => {
    expect(josa('서도혁', '와/과')).toBe('서도혁과');
    expect(josa('아르베시아', '와/과')).toBe('아르베시아와');
    expect(josa('이중원', '은/는')).toBe('이중원은');
    expect(josa('유진', '으로/로')).toBe('유진으로');
    expect(josa('카엘', '으로/로')).toBe('카엘로');
  });

  it('simulates all 5x4 (20) element x approach conversation reactions cleanly', () => {
    for (const el of ELEMENT_ORDER) {
      for (const opt of APPROACH_OPTIONS) {
        const res = simulateCharacterReaction(el, '서도혁', opt.key);
        expect(res.reactionSummary.length).toBeGreaterThan(5);
        expect(res.innerMonologue.length).toBeGreaterThan(5);
        expect(res.suggestedLine).toContain('서도혁');
      }
    }
  });

  it('다인 플롯에서 다른 캐릭터 생일이나 공용 줄거리 키워드가 개인 설정을 덮어쓰지 않는다', () => {
    const sharedPlotSummary = '황제 1995.01.01생 폭군 열정 집착 화염 드래곤이 지배하는 제국';
    const gentleChar = buildCharacterSaju({
      plotId: 'multi-1',
      plotTitle: '제국의 밤',
      plotSummary: sharedPlotSummary,
      character: {
        id: 'c-gentle',
        name: '리안',
        description: '다정하고 온화한 치유 마법사, 순애보 소꿉친구',
      },
      sameAgeYear: 2000,
    });
    // 개인 설명이 있으므로 plotSummary의 다른 캐릭터 생일(1995.01.01)을 가져오지 않는다
    expect(gentleChar.source).toBe('trait_inferred');
    // 개인 설명의 목(wood) 키워드(+3)가 공용 줄거리의 화(fire) 키워드(+1)보다 우선한다
    expect(gentleChar.dayMaster.stemElement).toBe('wood');
  });

  it('캐릭터끼리 궁합 삼각관계 지시문은 오행 흐름(상생·상극·비견)에 따라 달라진다', () => {
    // 2024-01-01 = 갑(목), 2024-01-03 = 병(화), 2024-01-07 = 경(금)
    const wood = calculateSajuFromBirth({ year: 2024, month: 1, day: 1, hour: null });
    const fire = calculateSajuFromBirth({ year: 2024, month: 1, day: 3, hour: null });
    const metal = calculateSajuFromBirth({ year: 2024, month: 1, day: 7, hour: null });
    const genPair = evaluateCompatibility(wood, fire, '캐릭터B', { selfName: '캐릭터A', isCharacterPair: true });
    const ctrlPair = evaluateCompatibility(wood, metal, '캐릭터C', { selfName: '캐릭터A', isCharacterPair: true });
    const samePair = evaluateCompatibility(wood, wood, '캐릭터D', { selfName: '캐릭터A', isCharacterPair: true });
    expect(genPair.flowType).toBe('a_generates_b');
    expect(ctrlPair.flowType).toBe('b_controls_a');
    expect(samePair.flowType).toBe('same_element');
    const prompts = new Set([
      genPair.trianglePrompt?.replaceAll('캐릭터B', 'X'),
      ctrlPair.trianglePrompt?.replaceAll('캐릭터C', 'X'),
      samePair.trianglePrompt?.replaceAll('캐릭터D', 'X'),
    ]);
    expect(prompts.size).toBe(3);
  });
});

describe('궁합 점수 분포 (v7.4 재보정 회귀)', () => {
  // 고정 시드로 실제 생년월일 쌍을 만들어, 점수가 한쪽으로 몰리지 않는지 확인한다
  let seed = 20261222;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const span = Date.UTC(2006, 0, 1) - Date.UTC(1960, 0, 1);
  const randomSaju = () => {
    const d = new Date(Date.UTC(1960, 0, 1) + rnd() * span);
    return calculateSajuFromBirth({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
  };
  const results = Array.from({ length: 3000 }, () => evaluateCompatibility(randomSaju(), randomSaju(), '상대'));
  const scores = results.map((r) => r.score).sort((a, b) => a - b);

  it('중앙값은 60~78점, 하위 10%는 60점 미만이다', () => {
    const median = scores[scores.length >> 1];
    expect(median).toBeGreaterThanOrEqual(60);
    expect(median).toBeLessThanOrEqual(78);
    expect(scores[Math.floor(scores.length * 0.1)]).toBeLessThan(60);
  });

  it('일곱 등급(60점 미만은 관계에 따라 세 가지)이 모두 나오고, 천생연분은 드물다(10% 미만)', () => {
    const counts = new Map<string, number>();
    results.forEach((r) => counts.set(r.grade, (counts.get(r.grade) ?? 0) + 1));
    expect(counts.size).toBe(7);
    expect((counts.get('천생연분') ?? 0) / results.length).toBeLessThan(0.1);
  });

  it('점수 이유의 가감 합계가 최종 점수와 같다 (범위 안일 때)', () => {
    for (const r of results.slice(0, 500)) {
      const sum = r.scoreBreakdown.reduce((acc, row) => acc + row.delta, 0);
      if (sum >= COMPAT_WEIGHTS.min && sum <= 99) expect(r.score).toBe(sum);
    }
  });
});

describe('정밀 사주 확장 (지장간·신강신약·진태양시 보정·조사)', () => {
  it('각 기둥에 지장간·지지 십신과 일간 신강/중화/신약 판정을 계산한다', () => {
    const p = calculateSajuFromBirth({ year: 1999, month: 5, day: 15, hour: 12, minute: 30 });
    expect(p.year.hiddenStems?.length).toBeGreaterThanOrEqual(2);
    expect(p.month.branchTenGod?.name).toBeTruthy();
    expect(['신강', '중화', '신약']).toContain(p.strength?.label);
    expect(p.birthLabel).toContain('12:30');
  });

  it('서울 진태양시 보정(−32분)은 23:15 출생을 당일 해시로 보정한다', () => {
    const standard = calculateSajuFromBirth({ year: 2024, month: 12, day: 6, hour: 23, minute: 15 });
    const solar = calculateSajuFromBirth({
      year: 2024,
      month: 12,
      day: 6,
      hour: 23,
      minute: 15,
      solarTimeCorrection: true,
    });
    expect(standard.hour?.branch).toBe('자');
    expect(solar.hour?.branch).toBe('해');
    expect(solar.day.label).not.toBe(standard.day.label);
  });

  it('숫자 ㄹ 받침(1로)과 영문 자음 끝이름(Leon은) 조사를 자연스럽게 붙인다', () => {
    expect(josa('1', '으로/로')).toBe('1로');
    expect(josa('7', '으로/로')).toBe('7로');
    expect(josa('Leon', '은/는')).toBe('Leon은');
    expect(josa('Kevin', '이/가')).toBe('Kevin이');
    expect(parseAgeFromText('20세기 초 배경의 제국')).toBeUndefined();
    expect(parseBirthFromText('3월 5일생 · 순애 선배')).toEqual({ month: 3, day: 5 });
    expect(parseBirthFromText('Birthday: 12/25')).toEqual({ month: 12, day: 25 });
    expect(parseBirthFromText('2035.07.14')).toEqual({ year: 2035, month: 7, day: 14 });
  });
});
