import type { HistoryEntry, SajuProfile, CompatibilityResult, ExtractedCharacter, ZetaPlotContext } from './types';

/**
 * 데모 plotId 접두사. 제타 URL 경로 세그먼트에 올 수 없는 문자(`:`)를 넣어
 * 실제 플롯 id와 절대 겹치지 않게 한다.
 */
export const DEMO_PLOT_PREFIX = '__demo__:';
export const ROOM_FALLBACK_PREFIX = '__room__:';
export const CUSTOM_PLOT_PREFIX = '__custom__:';

/** 이전 버전 데모 plotId (도감에 잘못 저장된 기록 정리용, 정확히 일치할 때만) */
const LEGACY_DEMO_PLOT_IDS = new Set(['demo-seodohyeok', 'demo-arvesia', 'demo-leejungwon']);

export function isDemoPlotId(plotId: string): boolean {
  return plotId.startsWith(DEMO_PLOT_PREFIX) || LEGACY_DEMO_PLOT_IDS.has(plotId);
}

/** 도감에 영구 저장하지 않는 임시 컨텍스트 ID 여부 (데모 · 미방문 방 간편 연결 · 직접 입력) */
export function isEphemeralPlotId(plotId: string): boolean {
  return (
    isDemoPlotId(plotId) ||
    plotId.startsWith(ROOM_FALLBACK_PREFIX) ||
    plotId.startsWith(CUSTOM_PLOT_PREFIX)
  );
}

/** 데모 플롯 여부 (플래그 또는 데모 전용 plotId) */
export function isDemoPlot(ctx: Pick<ZetaPlotContext, 'plotId' | 'isDemo'>): boolean {
  return Boolean(ctx.isDemo) || isDemoPlotId(ctx.plotId);
}

/** 인연 도감에 저장하지 않아야 하는 임시 컨텍스트 여부 */
export function isEphemeralContext(
  ctx: Pick<ZetaPlotContext, 'plotId' | 'isDemo' | 'isRoomFallback' | 'isCustom'>
): boolean {
  return Boolean(ctx.isDemo || ctx.isRoomFallback || ctx.isCustom) || isEphemeralPlotId(ctx.plotId);
}

/**
 * 인연 도감에 기록할 항목을 만든다.
 * 데모 체험·간편 연결·직접 입력은 사용자의 실제 도감을 오염시키지 않도록 null을 돌려준다.
 */
export function buildHistoryEntry(
  context: ZetaPlotContext,
  item: { character: ExtractedCharacter; saju: SajuProfile; compatibility: CompatibilityResult },
  now: number = Date.now()
): HistoryEntry | null {
  if (isEphemeralContext(context)) return null;
  return {
    key: `${context.plotId}::${item.character.name}`,
    plotId: context.plotId,
    plotTitle: context.title,
    characterId: item.character.id,
    characterName: item.character.name,
    imageUrl: item.character.imageUrl ?? context.imageUrl,
    url: context.url,
    score: item.compatibility.score,
    grade: item.compatibility.grade,
    characterElement: item.saju.dayMaster.stemElement,
    characterDayLabel: item.saju.dayMaster.label,
    source: item.saju.source,
    updatedAt: now,
  };
}

/** 이전 버전에서 잘못 저장된 데모·임시 기록을 걸러낸다. */
export function withoutDemoEntries(list: HistoryEntry[]): HistoryEntry[] {
  return list.filter((entry) => !isEphemeralPlotId(entry.plotId));
}

/** 엔진 등급 중 '밀당·애증' 필터에 해당하는 등급 (60~79점 구간) */
const TENSION_GRADES = new Set(['도파민 밀당', '애증 서사']);

export function isTensionGrade(grade: string): boolean {
  return TENSION_GRADES.has(grade);
}

/**
 * 동점을 같은 순위로 묶는 표준 경쟁 순위(1, 1, 3 …).
 * 입력은 점수 내림차순으로 정렬되어 있다고 가정한다.
 */
export function computeTieAwareRanks(scores: number[]): number[] {
  return scores.map((score, idx) => {
    const firstIdx = scores.findIndex((s) => s === score);
    return (firstIdx === -1 ? idx : firstIdx) + 1;
  });
}

export type HistorySort = 'score' | 'recent';

export function sortHistory(list: HistoryEntry[], sort: HistorySort): HistoryEntry[] {
  const copy = [...list];
  if (sort === 'recent') return copy.sort((a, b) => b.updatedAt - a.updatedAt);
  return copy.sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt);
}

/**
 * 새 컨텍스트가 들어왔을 때 유지할 선택 캐릭터 id.
 * 같은 플롯이고 이전에 고른 캐릭터가 여전히 있으면 그대로 두고,
 * 아니면 null(= 궁합 1위 자동 선택)을 돌려준다.
 */
export function nextSelectedCharId(
  prevPlotId: string | null,
  prevSelectedId: string | null,
  ctx: Pick<ZetaPlotContext, 'plotId' | 'characters'>
): string | null {
  if (prevPlotId === ctx.plotId && prevSelectedId && ctx.characters.some((c) => c.id === prevSelectedId)) {
    return prevSelectedId;
  }
  return null;
}
