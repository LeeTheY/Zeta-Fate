import type { ZetaPlotContext } from '../shared/types';
import { ROOM_FALLBACK_PREFIX } from '../shared/history';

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

/** 잘린 제목(앞부분만 보이는 헤더)으로 인정할 최소 글자 수 */
const MIN_PARTIAL_TITLE = 4;

/**
 * 채팅방 헤더 제목과 일치하는 캐시 플롯을 찾는다. 같은 제목이 우선이고,
 * 한쪽이 다른 쪽의 앞부분인 경우는 충분히 길고 후보가 하나일 때만 인정한다.
 * 제목이 비어 있거나 일치하는 캐시가 없으면 엉뚱한 최근 플롯을 붙이지 않고 null을 반환한다.
 */
export function matchCachedPlotByTitle(
  cache: Record<string, ZetaPlotContext>,
  title: string
): ZetaPlotContext | null {
  const normalize = (t?: string) => (t ?? '').trim().replace(/(?:…|\.{3})$/, '').trim().toLowerCase();
  const normalized = normalize(title);
  if (!normalized) return null;
  const list = Object.values(cache).sort((a, b) => b.extractedAt - a.extractedAt);
  const exact = list.find((p) => normalize(p.title) === normalized);
  if (exact) return exact;
  const partial = list.filter((p) => {
    const candidate = normalize(p.title);
    return (
      Math.min(candidate.length, normalized.length) >= MIN_PARTIAL_TITLE &&
      (candidate.startsWith(normalized) || normalized.startsWith(candidate))
    );
  });
  return partial.length === 1 ? partial[0] : null;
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

/**
 * 상세 페이지 캐시가 없는 채팅방이어도 방 제목과 헤더 이미지가 있으면
 * 즉시 궁합·운세·대화 코칭을 쓸 수 있는 간편 연결 컨텍스트를 만든다.
 */
export function buildRoomFallbackContext(
  roomCtx: ZetaPlotContext,
  now: number = Date.now()
): ZetaPlotContext | null {
  const title = (roomCtx.title ?? '').trim();
  if (!title || title === '제타 캐릭터' || title === '제타 메인' || /^zeta$/i.test(title)) {
    return null;
  }
  const plotId = roomCtx.plotId.startsWith(ROOM_FALLBACK_PREFIX)
    ? roomCtx.plotId
    : `${ROOM_FALLBACK_PREFIX}${roomCtx.plotId}`;
  return {
    ...roomCtx,
    plotId,
    title,
    pageType: 'room',
    isRoomFallback: true,
    extractedAt: now,
    characters: [
      {
        id: `${plotId}-char-0`,
        name: title.slice(0, 32),
        description: '',
        ...(roomCtx.imageUrl ? { imageUrl: roomCtx.imageUrl } : {}),
      },
    ],
  };
}
