// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDefaultAdultBirth, validateBirthInput } from '../birthValidation';
import {
  buildHistoryEntry,
  computeTieAwareRanks,
  isTensionGrade,
  nextSelectedCharId,
  sortHistory,
  withoutDemoEntries,
} from '../history';
import { copyTextSafely } from '../clipboard';
import { DEMO_PLOTS } from '../demoPlots';
import type { HistoryEntry, ZetaPlotContext } from '../types';
import { calculateSajuFromBirth } from '../../engine/manse';
import { buildCharacterSaju } from '../../engine/traitMapper';
import { evaluateCompatibility } from '../../engine/compatibility';

const NOW = new Date(2026, 11, 22);

describe('getDefaultAdultBirth', () => {
  it('현재 한국 날짜 기준 만 19세 성년 연도의 오늘 날짜를 반환하고 윤일을 보정한다', () => {
    expect(getDefaultAdultBirth(new Date('2026-12-22T03:00:00Z'))).toEqual({
      year: 2007,
      month: 12,
      day: 22,
    });
    // 윤일(2024-02-29)의 19년 전(2005년)은 평년이므로 2월 28일로 보정
    expect(getDefaultAdultBirth(new Date('2024-02-29T03:00:00Z'))).toEqual({
      year: 2005,
      month: 2,
      day: 28,
    });
  });
});

describe('validateBirthInput', () => {
  it('올해 출생 연도를 받아들인다 (연도 상한 하드코딩 회귀 방지)', () => {
    const res = validateBirthInput({ year: '2026', month: '3', day: '1' }, NOW);
    expect(res).toEqual({ ok: true, year: 2026, month: 3, day: 1 });
  });

  it('미래 연도·미래 날짜를 거부한다', () => {
    expect(validateBirthInput({ year: '2027', month: '1', day: '1' }, NOW)).toMatchObject({
      ok: false,
      field: 'year',
    });
    expect(validateBirthInput({ year: '2026', month: '12', day: '30' }, NOW)).toMatchObject({
      ok: false,
      field: 'day',
    });
  });

  it('빈 칸과 존재하지 않는 날짜를 필드 단위로 알려준다', () => {
    expect(validateBirthInput({ year: '', month: '5', day: '1' }, NOW)).toMatchObject({
      ok: false,
      field: 'year',
    });
    expect(validateBirthInput({ year: '2001', month: '2', day: '29' }, NOW)).toMatchObject({
      ok: false,
      field: 'day',
    });
    expect(validateBirthInput({ year: '2000', month: '13', day: '1' }, NOW)).toMatchObject({
      ok: false,
      field: 'month',
    });
  });
});

function makeItem(ctx: ZetaPlotContext) {
  const user = calculateSajuFromBirth({ year: 2000, month: 5, day: 15, hour: null, source: 'user_birth' });
  const character = ctx.characters[0];
  const saju = buildCharacterSaju({
    plotId: ctx.plotId,
    plotTitle: ctx.title,
    plotSummary: ctx.summary,
    character, sameAgeYear: 2000 });
  const compatibility = evaluateCompatibility(user, saju, character.name, { selfName: '나' });
  return { character, saju, compatibility };
}

describe('인연 도감 기록', () => {
  it('데모 플롯은 도감에 기록하지 않는다', () => {
    const demo = DEMO_PLOTS[0];
    expect(buildHistoryEntry(demo, makeItem(demo))).toBeNull();
  });

  it('실제 플롯은 기록 항목을 만든다', () => {
    const real: ZetaPlotContext = { ...DEMO_PLOTS[0], plotId: 'abc-123', isDemo: false };
    const entry = buildHistoryEntry(real, makeItem(real), 42);
    expect(entry).toMatchObject({ plotId: 'abc-123', key: `abc-123::${real.characters[0].name}`, updatedAt: 42 });
  });

  it('이전 버전에 저장된 데모 기록을 걸러낸다', () => {
    const list = [
      { plotId: 'demo-arvesia' },
      { plotId: '__demo__:arvesia' },
      { plotId: 'real-1' },
      { plotId: 'demo-real-slug' },
    ] as HistoryEntry[];
    // 이전 데모 id와 정확히 같을 때만 지우고, 'demo-'로 시작하는 실제 플롯은 보존
    expect(withoutDemoEntries(list).map((e) => e.plotId)).toEqual(['real-1', 'demo-real-slug']);
  });

  it('정렬: 점수순(동점은 최근순)과 최근순', () => {
    const list = [
      { key: 'a', score: 80, updatedAt: 1 },
      { key: 'b', score: 90, updatedAt: 2 },
      { key: 'c', score: 80, updatedAt: 3 },
    ] as HistoryEntry[];
    expect(sortHistory(list, 'score').map((e) => e.key)).toEqual(['b', 'c', 'a']);
    expect(sortHistory(list, 'recent').map((e) => e.key)).toEqual(['c', 'b', 'a']);
  });
});

describe('computeTieAwareRanks', () => {
  it('동점을 같은 순위로 묶는다', () => {
    expect(computeTieAwareRanks([87, 87, 76])).toEqual([1, 1, 3]);
    expect(computeTieAwareRanks([90, 80, 80, 80, 70])).toEqual([1, 2, 2, 2, 5]);
  });
});

describe('copyTextSafely', () => {
  afterEach(() => vi.restoreAllMocks());

  it('Clipboard API 성공 시 true', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await expect(copyTextSafely('hi')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hi');
    vi.unstubAllGlobals();
  });

  it('Clipboard API와 대체 경로가 모두 실패하면 false', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    (document as unknown as { execCommand: () => boolean }).execCommand = () => false;
    await expect(copyTextSafely('hi')).resolves.toBe(false);
    expect(document.querySelectorAll('textarea')).toHaveLength(0);
    vi.unstubAllGlobals();
  });
});

describe('캐릭터 생일 보정 범위', () => {
  it('엔진 범위(1900~2100) 안의 과거·미래 설정 생일을 허용한다', async () => {
    const { ENGINE_MAX_DATE, ENGINE_MIN_YEAR } = await import('../birthValidation');
    expect(validateBirthInput({ year: '1905', month: '1', day: '1' }, ENGINE_MAX_DATE, ENGINE_MIN_YEAR).ok).toBe(true);
    expect(validateBirthInput({ year: '2090', month: '7', day: '7' }, ENGINE_MAX_DATE, ENGINE_MIN_YEAR).ok).toBe(true);
    expect(validateBirthInput({ year: '1899', month: '7', day: '7' }, ENGINE_MAX_DATE, ENGINE_MIN_YEAR).ok).toBe(false);
  });
});

describe('도감 필터와 선택 유지', () => {
  it('밀당·애증 필터는 엔진 등급 기준(60~79점)', () => {
    expect(isTensionGrade('도파민 밀당')).toBe(true);
    expect(isTensionGrade('애증 서사')).toBe(true);
    expect(isTensionGrade('은근히 스며드는 사이')).toBe(false);
    expect(isTensionGrade('찰떡 케미')).toBe(false);
  });

  it('같은 플롯 재동기화 시 고른 캐릭터를 유지하고, 다른 플롯이면 1위로', () => {
    const ctx = { plotId: 'p1', characters: [{ id: 'a' }, { id: 'b' }] } as unknown as ZetaPlotContext;
    expect(nextSelectedCharId('p1', 'b', ctx)).toBe('b');
    expect(nextSelectedCharId('p0', 'b', ctx)).toBeNull();
    expect(nextSelectedCharId('p1', 'zzz', ctx)).toBeNull();
    expect(nextSelectedCharId(null, null, ctx)).toBeNull();
  });
});

describe('숫자 형식 검증', () => {
  it('지수·16진·음수 표기를 거부한다', () => {
    expect(validateBirthInput({ year: '2e3', month: '1', day: '1' }, NOW)).toMatchObject({ ok: false, field: 'year' });
    expect(validateBirthInput({ year: '0x7D0', month: '1', day: '1' }, NOW)).toMatchObject({ ok: false, field: 'year' });
    expect(validateBirthInput({ year: '2000', month: '1', day: '-1' }, NOW)).toMatchObject({
      ok: false,
      field: 'day',
      message: '숫자만 입력해 주세요.',
    });
  });
});

import { chemistryTone } from '../chemistry';

describe('chemistryTone', () => {
  it('온도 구간마다 다른 라벨과 색을 준다', () => {
    expect(chemistryTone(63).label).toBe('미지근');
    expect(chemistryTone(70).label).toBe('따뜻함');
    expect(chemistryTone(85).label).toBe('뜨거움');
    expect(chemistryTone(90).label).toBe('불타는 중');
    expect(new Set([63, 75, 85, 95].map((t) => chemistryTone(t).color)).size).toBe(4);
  });
});

