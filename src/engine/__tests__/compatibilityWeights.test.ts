import { describe, expect, it } from 'vitest';
import type { SajuProfile } from '../../shared/types';
import { evaluateCompatibility } from '../compatibility';
import { buildPillar, calculateSajuFromBirth, STEMS, BRANCHES } from '../manse';

const pillar = (label: string) => buildPillar(STEMS.findIndex((s) => s.ko === label[0]), BRANCHES.findIndex((b) => b.ko === label[1]));

/** 년·월·일주만 골라 만든 명식. 강약 오행은 서로 보완되지 않게 고정한다 */
const chart = (year: string, month: string, day: string, extra: Partial<SajuProfile> = {}): SajuProfile => ({
  ...calculateSajuFromBirth({ year: 2000, month: 1, day: 1, source: 'user_birth' }),
  year: pillar(year), month: pillar(month), day: pillar(day), dayMaster: pillar(day),
  dominantElement: 'wood', weakElement: 'metal', ...extra,
});
const deltas = (a: SajuProfile, b: SajuProfile) => evaluateCompatibility(a, b, '상대').scoreBreakdown.slice(1).map((r) => r.delta);

// README '궁합 점수 공식' 표와 같은 값. 배점을 바꾸면 README도 함께 고친다.
describe('README 배점표', () => {
  // 기준: 나 = 갑자(子)년 갑자월, 상대 = 갑자년 갑자월 → 띠·월지는 관계 없음
  const me = (day: string, extra?: Partial<SajuProfile>) => chart('갑자', '갑자', day, extra);
  const NEUTRAL = '갑자';
  it.each([
    ['내가 생함', '갑자', '병인', [19]],
    ['상대가 생함', '병인', '갑자', [21]],
    ['같은 오행', '갑자', '갑인', [8]],
    ['내가 극함', '갑자', '무인', [-6]],
    ['상대가 극함', '무인', '갑자', [-8]],
    ['천간합 (음양 균형 포함)', '갑인', '기묘', [-6, 18, 3]],
    ['천간충', '갑인', '경인', [-8, -8]],
    ['일지 관계 없음', '갑자', '갑술', [8]],
    ['일지 육합 (자축, 음양 균형 포함)', '갑자', '을축', [8, 14, 3]],
    ['일지 반합', '갑자', '갑신', [8, 9]],
    ['일지 충', '갑자', '갑오', [8, -10]],
    ['일지 원진 (음양 균형 포함)', '갑자', '을미', [8, -5, 3]],
  ])('%s: %s × %s', (_, a, b, expected) => expect(deltas(me(a), me(b))).toEqual(expected));

  it.each([
    ['띠 육합', '을축', NEUTRAL, 6],
    ['띠 반합', '갑신', NEUTRAL, 5],
    ['띠 충', '갑오', NEUTRAL, -6],
    ['띠 원진', '을미', NEUTRAL, -4],
    ['월지 육합', NEUTRAL, '을축', 5],
    ['월지 충', NEUTRAL, '갑오', -4],
  ])('%s', (_, year, month, delta) => expect(deltas(chart(NEUTRAL, NEUTRAL, '갑자'), chart(year, month, '갑인'))).toEqual([8, delta]));

  it('약한 오행 보완', () => {
    expect(deltas(me('갑자'), me('갑인', { dominantElement: 'metal' }))).toEqual([8, 6]);
    expect(deltas(me('갑자'), me('갑인', { weakElement: 'wood' }))).toEqual([8, 4]);
  });

  it('기준점은 50점이고 총점은 근거의 합이다', () => {
    const r = evaluateCompatibility(me('갑자'), me('갑인'), '상대');
    expect(r.scoreBreakdown[0].delta).toBe(50);
    expect(r.score).toBe(58);
  });
});

describe('60점 미만 등급 문구', () => {
  const me = (day: string) => chart('갑자', '갑자', day);
  it('감점이 하나도 없으면 충돌이 큰 관계라고 하지 않는다', () => {
    const r = evaluateCompatibility(me('갑자'), me('갑인'), '상대');
    expect(r.grade).toBe('잔잔한 평궁합');
    expect(r.headline).not.toContain('충돌');
  });
  it('같은 오행인데 감점이 있으면 정반대라고 하지 않는다', () => {
    const r = evaluateCompatibility(me('갑자'), me('갑오'), '상대');
    expect(r.grade).toBe('닮은꼴 신경전');
    expect(r.headline).not.toContain('정반대');
  });
  it('상극이면 기존 문구를 쓴다', () => {
    expect(evaluateCompatibility(me('갑자'), me('무인'), '상대').grade).toBe('강렬한 극과 극');
  });
});
