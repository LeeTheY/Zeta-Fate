import { describe, expect, it } from 'vitest';
import type { ElementKey } from '../../shared/types';
import { buildCharacterSaju, parseAgeFromText, parseBirthFromText } from '../traitMapper';

describe('소개글에서 생일 읽기', () => {
  it.each([
    ['2023년 5월 1일에 입사한 신입. 생일: 11월 3일', { month: 11, day: 3 }],
    ['첫 만남은 2020년 1월 3일. 1998.11.02 출생', { year: 1998, month: 11, day: 2 }],
    ['생일은 3월 5일', { month: 3, day: 5 }],
    ['3월 5일이 생일이다', { month: 3, day: 5 }],
    ['생일 - 3월 5일', { month: 3, day: 5 }],
    ['생일(3월 5일)', { month: 3, day: 5 }],
    ['생년월일: 980305', { year: 1998, month: 3, day: 5 }],
    ['생일: 19980305', { year: 1998, month: 3, day: 5 }],
    ['생일: 98년 3월 5일', { year: 1998, month: 3, day: 5 }],
    ['98년 3월 5일생', { year: 1998, month: 3, day: 5 }],
    ['1998년 3월 5일에 태어난 회장', { year: 1998, month: 3, day: 5 }],
    ['서도혁 / 1998.03.05 / 남자', { year: 1998, month: 3, day: 5 }],
  ])('%s', (input, expected) => {
    expect(parseBirthFromText(input)).toEqual(expected);
  });

  it.each(['2024.03.05 업데이트 / 까칠한 회장님', '첫 만남은 2020년 1월 3일이었다', '기념일은 3월 5일'])(
    '생일이 아닌 날짜는 쓰지 않는다: %s',
    (input) => expect(parseBirthFromText(input)).toBeUndefined()
  );
});

describe('소개글에서 나이 읽기', () => {
  it.each([
    ['12살 때 입양됐다. 나이: 28세', 28],
    ['17살부터 함께한 소꿉친구. 25세', 25],
    ['만 19세 이상 이용가. 29살 회사원', 29],
    ['5살 때 부모를 잃었다. 현재 27세', 27],
    ['3살 연상의 선배, 24살', 24],
    ['나이: 22', 22],
    ['나이는 만 31세', 31],
    ['나이: 20대', 23],
    ['나이: 1024살 (외형 20대)', 23],
  ])('%s', (input, expected) => expect(parseAgeFromText(input)).toBe(expected));

  it.each(['1024살 뱀파이어', '118세 엘프', '1,024살 마왕', '1950대 배경'])('사람 나이로 볼 수 없으면 비운다: %s', (input) =>
    expect(parseAgeFromText(input)).toBeUndefined()
  );
});

const infer = (description: string, name = '이안', plotId = 'p') =>
  buildCharacterSaju({ plotId, plotTitle: '', plotSummary: '', character: { id: 'c', name, description }, sameAgeYear: 2000 });

describe('설정 키워드로 오행 추정하기', () => {
  it.each([
    '누구에게도 기대지 않는다',
    '무도회장에서 만났다',
    '출판사 편집자',
    '자연스럽게 말을 건다',
    '불길한 예감',
    '불안정하고 불규칙한 생활',
    '불성실한 직원',
    '다정하지 않고 전혀 배려하지 않는다',
    '집착이 없는 사람',
  ])('다른 뜻이거나 부정된 단어는 세지 않는다: %s', (d) => expect(infer(d).matchedKeywords ?? []).toEqual([]));

  it('같은 단어가 제대로 쓰인 곳이 하나라도 있으면 센다', () => {
    expect(infer('불성실해 보여도 일에는 성실하다').matchedKeywords).toContain('성실');
    expect(infer('다정한 회장').matchedKeywords).toEqual(expect.arrayContaining(['다정', '회장']));
  });

  it('단서가 없으면 다섯 오행이 고르게 나온다', () => {
    const count: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    for (let i = 0; i < 5000; i++) count[infer('평범한 회사원', `이름${i % 50}`, `plot-${i}`).dayMaster.stemElement] += 1;
    for (const n of Object.values(count)) {
      expect(n / 5000).toBeGreaterThan(0.16);
      expect(n / 5000).toBeLessThan(0.24);
    }
  });
});
