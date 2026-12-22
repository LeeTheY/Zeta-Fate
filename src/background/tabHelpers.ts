import type { ZetaPlotContext } from '../shared/types';

/**
 * URL이 실제 제타(zeta-ai.io) 호스트인지 검증한다.
 * 문자열 포함 검사(includes)는 쿼리스트링이나 외부 도메인에 오매칭될 수 있어 URL 파싱으로 판별한다.
 */
export function isZetaUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    // manifest.json host_permissions("https://zeta-ai.io/*")와 정확히 일치시킨다
    return protocol === 'https:' && hostname === 'zeta-ai.io';
  } catch {
    return false;
  }
}

/**
 * 채팅방 헤더 제목과 일치하는 캐시 플롯을 찾는다.
 * 제목이 비어 있거나 일치하는 캐시가 없으면 엉뚱한 최근 플롯을 붙이지 않고 null을 반환한다.
 */
export function matchCachedPlotByTitle(
  cache: Record<string, ZetaPlotContext>,
  title: string
): ZetaPlotContext | null {
  const normalized = (title ?? '').trim().toLowerCase();
  if (!normalized) return null;
  const list = Object.values(cache).sort((a, b) => b.extractedAt - a.extractedAt);
  return (
    list.find((p) => {
      const candidate = (p.title ?? '').trim().toLowerCase();
      return Boolean(candidate) && (candidate.includes(normalized) || normalized.includes(candidate));
    }) ?? null
  );
}

/**
 * 채팅방 컨텍스트에 일치하는 캐시 플롯의 등장인물 정보를 병합한다.
 */
export function mergeRoomWithCachedPlot(
  roomCtx: ZetaPlotContext,
  matched: ZetaPlotContext,
  now: number = Date.now()
): ZetaPlotContext {
  return {
    ...matched,
    pageType: 'room',
    url: roomCtx.url,
    extractedAt: now,
  };
}
